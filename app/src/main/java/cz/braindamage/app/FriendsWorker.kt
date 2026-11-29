package cz.braindamage.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequest
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.LocalDate
import java.time.ZoneId
import java.util.concurrent.TimeUnit

// Kontrola výsledků přátel na pozadí (jen když to hráč zapne). Hra (ui-friends.js) předá přes most
// seznam přátel, už viděné dnešní výsledky a texty; worker zhruba každých 15 minut přečte témata
// přátel na ntfy.sh a na nové dnešní výsledky upozorní. Texty jsou z i18n.js, tady se jen dosazují.
class FriendsWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {

    override fun doWork(): Result {
        val p = prefs(applicationContext)
        val cfg = try { JSONObject(p.getString(KEY_CFG, null) ?: return Result.success()) } catch (e: Exception) { return Result.success() }
        if (!cfg.optBoolean("notify") || MainActivity.visible) return Result.success()
        val friends = cfg.optJSONObject("friends") ?: return Result.success()
        if (friends.length() == 0) return Result.success()
        val topics = friends.keys().asSequence().toList().joinToString(",") { topic(it) }
        val text = try { get("$NTFY/$topics/json?poll=1&since=12h") } catch (e: Exception) { return Result.retry() }
        val today = LocalDate.now(ZoneId.of("Europe/Prague")).toString()
        // už viděné: z hry (cfg.seen) a z dřívějších upozornění, jen dnešní
        val seen = HashSet<String>()
        cfg.optJSONArray("seen")?.let { for (i in 0 until it.length()) seen.add(it.optString(i)) }
        for (k in p.getStringSet(KEY_SEEN, emptySet()) ?: emptySet()) if (k.contains("|$today|")) seen.add(k)
        val tx = cfg.optJSONObject("tx") ?: JSONObject()
        val lines = ArrayList<String>()
        for (row in text.lineSequence()) {
            val e = try { JSONObject(row) } catch (x: Exception) { continue }
            if (e.optString("event") != "message") continue
            val m = try { JSONObject(e.optString("message")) } catch (x: Exception) { continue }
            val c = m.optString("c")
            if (m.optString("k") != "s" || !friends.has(c) || e.optString("topic") != topic(c)) continue
            val d = m.optJSONObject("d")?.optJSONObject(today) ?: continue
            for (slot in d.keys()) {
                val a = d.optJSONArray(slot) ?: continue
                if (seen.add("$c|$today|$slot")) lines.add(line(tx, friends.optString(c), slot, a))
            }
        }
        p.edit().putStringSet(KEY_SEEN, seen.filter { it.contains("|$today|") }.toSet()).apply()
        if (lines.isNotEmpty()) notify(tx.optString("title", "Braindamage"), lines)
        return Result.success()
    }

    // „Jana – Číslo dne · Střední: 1:23“ podle šablon z hry
    private fun line(tx: JSONObject, name: String, slot: String, a: JSONArray): String {
        val parts = slot.split("-")
        val num = parts[0] == "num"
        val dl = (if (num) parts.getOrNull(1) else parts.getOrNull(2)) ?: "hard"
        val game = if (num) tx.optString("num") else tx.optString("word") + " (" + parts.getOrElse(1) { "" }.uppercase() + ")"
        val title = game + " · " + tx.optString(dl)
        val ms = a.optLong(1)
        val res = if (num) {
            if (a.optInt(0) == 1) time(ms) else tx.optString("notSolved")
        } else {
            if (a.optInt(2) > 0) tx.optString("fWord").replace("{0}", a.optInt(2).toString()).replace("{1}", time(ms)) else tx.optString("noWord")
        }
        return tx.optString("result", "{0} – {1}: {2}").replace("{0}", name).replace("{1}", title).replace("{2}", res)
    }

    private fun time(ms: Long): String {
        val s = ms / 1000
        return "${s / 60}:${(s % 60).toString().padStart(2, '0')}"
    }

    private fun get(url: String): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15000
        c.readTimeout = 20000
        try {
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally {
            c.disconnect()
        }
    }

    @SuppressLint("MissingPermission")
    private fun notify(title: String, lines: List<String>) {
        val ctx = applicationContext
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, title, NotificationManager.IMPORTANCE_DEFAULT))
        val open = PendingIntent.getActivity(
            ctx, 0,
            Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val style: NotificationCompat.Style = if (lines.size > 1) {
            NotificationCompat.InboxStyle().also { s -> lines.forEach { s.addLine(it) } }
        } else {
            NotificationCompat.BigTextStyle().bigText(lines[0])
        }
        val n = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(title)
            .setContentText(lines[0])
            .setStyle(style)
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        try { NotificationManagerCompat.from(ctx).notify(NOTIF_ID, n) } catch (e: SecurityException) { }
    }

    companion object {
        private const val NTFY = "https://ntfy.sh"
        private const val PREFS = "friends"
        private const val KEY_CFG = "cfg"
        private const val KEY_SEEN = "seen"
        private const val CHANNEL = "friends"
        private const val NOTIF_ID = 7
        private const val WORK = "friends"

        fun topic(c: String) = "braindamage-" + c.lowercase()
        private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

        // Uloží nastavení z hry a podle něj naplánuje, nebo zruší kontrolu na pozadí.
        fun configure(ctx: Context, json: String) {
            prefs(ctx).edit().putString(KEY_CFG, json).apply()
            val cfg = try { JSONObject(json) } catch (e: Exception) { JSONObject() }
            val wm = WorkManager.getInstance(ctx)
            if (cfg.optBoolean("notify") && (cfg.optJSONObject("friends")?.length() ?: 0) > 0) {
                val req = PeriodicWorkRequest.Builder(FriendsWorker::class.java, 15, TimeUnit.MINUTES)
                    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                    .build()
                wm.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, req)
            } else {
                wm.cancelUniqueWork(WORK)
            }
        }
    }
}
