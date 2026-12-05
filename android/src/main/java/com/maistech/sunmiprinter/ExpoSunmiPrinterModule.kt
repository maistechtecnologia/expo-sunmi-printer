package com.maistech.sunmiprinter

import android.Manifest
import android.content.pm.PackageManager
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.Context
import android.os.Build
import android.util.Base64
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.util.UUID

private val SPP: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

/** SUNMI devices expose the built-in printer as this virtual Bluetooth device ("InnerPrinter"). */
private const val SUNMI_INNER_PRINTER = "00:11:22:33:44:55"

private const val CHUNK_SIZE = 1024

class PrinterException(code: String, message: String, cause: Throwable? = null) :
  CodedException(code, message, cause)

@SuppressLint("MissingPermission") // BLUETOOTH_CONNECT is requested from JS before any call
class ExpoSunmiPrinterModule : Module() {
  /** One job at a time: a printer is a single shared resource. */
  private val lock = Any()

  private val builtIn = BuiltInPrinter { appContext.reactContext }

  private val adapter: BluetoothAdapter?
    get() {
      val context = appContext.reactContext ?: return null
      val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager?
      return manager?.adapter
    }

  override fun definition() = ModuleDefinition {
    Name("ExpoSunmiPrinter")

    Function("getDeviceInfo") {
      mapOf(
        "manufacturer" to Build.MANUFACTURER,
        "model" to Build.MODEL,
        "sdkInt" to Build.VERSION.SDK_INT,
        "isSunmi" to Build.MANUFACTURER.equals("SUNMI", ignoreCase = true),
      )
    }

    AsyncFunction("hasBuiltInPrinter") {
      val bt = adapter ?: return@AsyncFunction false
      bt.isEnabled && bt.bondedDevices.any { it.address == SUNMI_INNER_PRINTER }
    }

    /**
     * Paired devices that may be printers. Skips the SUNMI virtual printer, computers and audio
     * devices. Phones are kept: a SUNMI handheld running the bridge app shows up as one.
     */
    AsyncFunction("listPairedDevices") {
      val bt = requireAdapter()
      bt.bondedDevices
        .filter { it.address != SUNMI_INNER_PRINTER }
        .filter {
          val major = it.bluetoothClass?.majorDeviceClass
          major != BluetoothClass.Device.Major.COMPUTER && major != BluetoothClass.Device.Major.AUDIO_VIDEO
        }
        .sortedBy { if (it.bluetoothClass?.majorDeviceClass == BluetoothClass.Device.Major.IMAGING) 0 else 1 }
        .map { mapOf("name" to (it.name ?: it.address), "address" to it.address) }
    }

    /** True when the SUNMI printer service is installed and reports a printer. */
    AsyncFunction("isPrinterServiceAvailable") {
      builtIn.isAvailable()
    }

    /** Built-in printer state from the SUNMI printer service: `{ state, code, ready }`. */
    AsyncFunction("getPrinterStatus") {
      builtIn.status()
    }

    /**
     * Prints a job on the built-in printer through the SUNMI printer service and resolves once the
     * printer confirms it. Rejects with `ERR_SERVICE_UNAVAILABLE` when there is no service.
     */
    AsyncFunction("printBuiltInJob") { ops: List<Map<String, Any?>> ->
      synchronized(lock) { builtIn.print(ops) }
    }

    /** Prints on the SUNMI built-in printer. `data` is ESC/POS encoded as base64. */
    AsyncFunction("printBuiltIn") { data: String ->
      send(SUNMI_INNER_PRINTER, decode(data))
    }

    /** Sends ESC/POS to a paired Bluetooth (SPP) printer. `data` is base64. */
    AsyncFunction("printBluetooth") { address: String, data: String ->
      send(address, decode(data))
    }
  }

  private fun requireAdapter(): BluetoothAdapter {
    val bt = adapter ?: throw PrinterException("ERR_NO_BLUETOOTH", "This device has no Bluetooth.")
    if (!bt.isEnabled) throw PrinterException("ERR_BLUETOOTH_OFF", "Bluetooth is turned off.")
    return bt
  }

  private fun decode(data: String): ByteArray = try {
    Base64.decode(data, Base64.DEFAULT)
  } catch (e: IllegalArgumentException) {
    throw PrinterException("ERR_INVALID_DATA", "Print data is not valid base64.", e)
  }

  private fun send(address: String, bytes: ByteArray) = synchronized(lock) {
    val bt = requireAdapter()
    if (!BluetoothAdapter.checkBluetoothAddress(address)) {
      throw PrinterException("ERR_INVALID_ADDRESS", "Invalid Bluetooth address: $address")
    }
    if (bt.bondedDevices.none { it.address == address }) {
      throw PrinterException("ERR_NOT_PAIRED", "Printer $address is not paired with this device.")
    }
    // On Android 12+, cancelDiscovery needs SCAN even for an already paired printer.
    // Printing only needs CONNECT, so skip this optional optimization without SCAN.
    val canCancelDiscovery = Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
      appContext.reactContext?.checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) == PackageManager.PERMISSION_GRANTED
    if (canCancelDiscovery) bt.cancelDiscovery()
    var socket: BluetoothSocket? = null
    try {
      socket = bt.getRemoteDevice(address).createRfcommSocketToServiceRecord(SPP)
      socket.connect()
      val out = socket.outputStream
      var offset = 0
      while (offset < bytes.size) {
        val n = minOf(CHUNK_SIZE, bytes.size - offset)
        out.write(bytes, offset, n)
        out.flush()
        offset += n
      }
      // SPP has no print acknowledgement: give the other side time to read before closing.
      Thread.sleep(400L + bytes.size / 4)
    } catch (e: IOException) {
      throw PrinterException("ERR_PRINT_FAILED", "Could not reach printer $address: ${e.message}", e)
    } finally {
      try { socket?.close() } catch (_: IOException) { }
    }
  }
}
