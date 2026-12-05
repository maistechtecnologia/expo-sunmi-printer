package com.maistech.sunmiprinter

import android.content.Context
import android.os.RemoteException
import android.util.Base64
import com.sunmi.peripheral.printer.InnerPrinterCallback
import com.sunmi.peripheral.printer.InnerPrinterException
import com.sunmi.peripheral.printer.InnerPrinterManager
import com.sunmi.peripheral.printer.InnerResultCallback
import com.sunmi.peripheral.printer.SunmiPrinterService
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

private const val BIND_TIMEOUT_MS = 3_000L
private const val JOB_TIMEOUT_MS = 60_000L

private const val ESC: Byte = 0x1b
private const val GS: Byte = 0x1d

/** Printer state as reported by `updatePrinterState()` in the SUNMI printer service. */
private val STATES = mapOf(
  1 to "ready",
  2 to "initializing",
  3 to "error",
  4 to "out-of-paper",
  5 to "overheated",
  6 to "cover-open",
  7 to "cutter-error",
  8 to "ready", // cutter error recovered
  9 to "black-mark-not-found",
  505 to "no-printer",
  507 to "firmware-update-failed",
)

/** Errors raised before printing, by state. */
private val STATE_ERRORS = mapOf(
  "out-of-paper" to ("ERR_OUT_OF_PAPER" to "The printer is out of paper."),
  "overheated" to ("ERR_OVERHEATED" to "The printer is overheated. Wait for it to cool down."),
  "cover-open" to ("ERR_COVER_OPEN" to "The printer cover is open."),
  "no-printer" to ("ERR_NO_PRINTER" to "This device has no built-in printer."),
)

/**
 * The SUNMI built-in printer through the official printer service (`woyou.aidlservice.jiuiv5`).
 * Text goes as Unicode (no transliteration), jobs run in transaction mode so the result is the real
 * print outcome, and the printer state can be read.
 */
class BuiltInPrinter(private val context: () -> Context?) {
  @Volatile private var service: SunmiPrinterService? = null

  private val connection = object : InnerPrinterCallback() {
    override fun onConnected(s: SunmiPrinterService) {
      service = s
      pending?.countDown()
    }

    override fun onDisconnected() {
      service = null
    }
  }

  @Volatile private var pending: CountDownLatch? = null

  /** Binds on first use. `null` when the device has no SUNMI printer service. */
  @Synchronized
  fun connect(): SunmiPrinterService? {
    service?.let { if (it.asBinder().isBinderAlive) return it }
    service = null
    val ctx = context() ?: return null
    val latch = CountDownLatch(1)
    pending = latch
    val bound = try {
      InnerPrinterManager.getInstance().bindService(ctx, connection)
    } catch (e: InnerPrinterException) {
      false
    } catch (e: SecurityException) {
      false
    }
    if (!bound) return null
    if (!latch.await(BIND_TIMEOUT_MS, TimeUnit.MILLISECONDS)) {
      try { InnerPrinterManager.getInstance().unBindService(ctx, connection) } catch (_: Exception) { }
      return null
    }
    return service
  }

  fun isAvailable(): Boolean {
    val s = connect() ?: return false
    return try {
      InnerPrinterManager.getInstance().hasPrinter(s)
    } catch (e: RemoteException) {
      service = null
      false
    }
  }

  fun status(): Map<String, Any> {
    val s = connect() ?: return mapOf("state" to "unavailable", "code" to -1, "ready" to false)
    val code = try {
      s.updatePrinterState()
    } catch (e: RemoteException) {
      service = null
      return mapOf("state" to "unavailable", "code" to -1, "ready" to false)
    }
    val state = STATES[code] ?: "unknown"
    return mapOf("state" to state, "code" to code, "ready" to (state == "ready"))
  }

  /**
   * Prints a job (see `src/builtin.ts` for the ops) and waits until the paper is out.
   * Throws `ERR_SERVICE_UNAVAILABLE` when there is no printer service, so the caller can fall back
   * to ESC/POS over the virtual Bluetooth printer.
   */
  fun print(ops: List<Map<String, Any?>>) {
    val s = connect()
      ?: throw PrinterException("ERR_SERVICE_UNAVAILABLE", "The SUNMI printer service is not available.")
    try {
      checkReady(s)
      run(s, ops)
    } catch (e: RemoteException) {
      service = null
      throw PrinterException("ERR_PRINT_FAILED", "The printer service failed: ${e.message}", e)
    }
  }

  private fun checkReady(s: SunmiPrinterService) {
    val code = s.updatePrinterState()
    val state = STATES[code] ?: "unknown"
    if (state == "ready" || state == "initializing") return
    val (err, message) = STATE_ERRORS[state]
      ?: ("ERR_PRINTER_ERROR" to "The printer is not ready (state $code: $state).")
    throw PrinterException(err, message)
  }

  private fun run(s: SunmiPrinterService, ops: List<Map<String, Any?>>) {
    val done = CountDownLatch(1)
    var failure: PrinterException? = null
    val result = object : InnerResultCallback() {
      override fun onRunResult(isSuccess: Boolean) {}
      override fun onReturnString(result: String?) {}
      override fun onRaiseException(code: Int, msg: String?) {
        failure = PrinterException("ERR_PRINT_FAILED", "Print failed (SUNMI code $code): ${msg ?: "unknown error"}")
        done.countDown()
      }
      override fun onPrintResult(code: Int, msg: String?) {
        if (code != 0) {
          failure = PrinterException("ERR_PRINT_FAILED", "Print failed (SUNMI code $code): ${msg ?: "unknown error"}")
        }
        done.countDown()
      }
    }

    s.enterPrinterBuffer(true)
    try {
      s.sendRAWData(byteArrayOf(ESC, 0x40), null) // initialize
      for (op in ops) apply(s, op)
    } catch (e: Exception) {
      try { s.exitPrinterBuffer(false) } catch (_: RemoteException) { }
      throw e
    }
    s.exitPrinterBufferWithCallback(true, result)

    if (!done.await(JOB_TIMEOUT_MS, TimeUnit.MILLISECONDS)) {
      throw PrinterException("ERR_PRINT_TIMEOUT", "The printer did not confirm the job in time.")
    }
    failure?.let { throw it }
  }

  private fun apply(s: SunmiPrinterService, op: Map<String, Any?>) {
    when (op["type"]) {
      "text" -> {
        val bold = op["bold"] == true
        val underline = op["underline"] == true
        val tall = op["tall"] == true
        s.setAlignment(int(op["align"], 0), null)
        s.setFontSize(float(op["fontSize"], 24f), null)
        s.sendRAWData(byteArrayOf(ESC, 0x45, flag(bold), ESC, 0x2d, flag(underline), GS, 0x21, flag(tall)), null)
        s.printText(op["text"] as? String ?: "", null)
        s.sendRAWData(byteArrayOf(ESC, 0x45, 0, ESC, 0x2d, 0, GS, 0x21, 0), null)
        s.setAlignment(0, null)
      }
      "qrcode" -> {
        s.setAlignment(1, null)
        s.printQRCode(op["data"] as? String ?: "", int(op["size"], 5), 1, null) // error correction M
        s.lineWrap(1, null)
        s.setAlignment(0, null)
      }
      "feed" -> {
        val lines = int(op["lines"], 0)
        if (lines > 0) s.lineWrap(lines, null)
      }
      "raw" -> s.sendRAWData(decode(op["data"] as? String ?: ""), null)
      "cut" -> s.cutPaper(null)
      else -> throw PrinterException("ERR_INVALID_DATA", "Unknown print operation: ${op["type"]}")
    }
  }

  private fun flag(on: Boolean): Byte = if (on) 1 else 0

  private fun int(value: Any?, default: Int) = (value as? Number)?.toInt() ?: default

  private fun float(value: Any?, default: Float) = (value as? Number)?.toFloat() ?: default

  private fun decode(data: String): ByteArray = try {
    Base64.decode(data, Base64.DEFAULT)
  } catch (e: IllegalArgumentException) {
    throw PrinterException("ERR_INVALID_DATA", "Print data is not valid base64.", e)
  }
}
