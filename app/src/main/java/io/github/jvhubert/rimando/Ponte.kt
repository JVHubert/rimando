package io.github.jvhubert.rimando

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject

/**
 * Ponte entre o jogo (JavaScript) e o celular.
 * O jogo chama window.Nativo.ouvir(); aqui o reconhecimento de voz em português roda e devolve
 * window.aoOuvir(tipo, dado), com tipo = "nivel" | "parcial" | "final" | "erro".
 */
class Ponte(private val atividade: MainActivity, private val web: WebView) {

    private val principal = Handler(Looper.getMainLooper())
    private var reconhecedor: SpeechRecognizer? = null
    private var ouvindo = false
    private var silenciado = false

    private fun js(codigo: String) {
        principal.post { web.evaluateJavascript(codigo, null) }
    }

    private fun avisar(tipo: String, dado: String) {
        js("window.aoOuvir && window.aoOuvir(${JSONObject.quote(tipo)}, ${JSONObject.quote(dado)})")
    }

    @JavascriptInterface
    fun temPermissao(): Boolean = atividade.temMicrofone()

    @JavascriptInterface
    fun pedirPermissao() {
        principal.post {
            atividade.pedirMicrofone { ok -> js("window.aoPermissao && window.aoPermissao($ok)") }
        }
    }

    @JavascriptInterface
    fun ouvir() {
        principal.post { iniciar() }
    }

    @JavascriptInterface
    fun parar() {
        principal.post { encerrar(); silenciar(false) }
    }

    fun destruir() {
        principal.post { encerrar(); silenciar(false) }
    }

    private fun iniciar() {
        if (!atividade.temMicrofone()) { avisar("erro", "permissao"); return }
        if (!SpeechRecognizer.isRecognitionAvailable(atividade)) { avisar("erro", "indisponivel"); return }
        encerrar()
        silenciar(true)
        val r = SpeechRecognizer.createSpeechRecognizer(atividade)
        reconhecedor = r
        r.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) { ouvindo = true }
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(rmsdB: Float) { avisar("nivel", rmsdB.toString()) }
            override fun onBufferReceived(buffer: ByteArray?) {}
            override fun onEndOfSpeech() {}
            override fun onError(error: Int) {
                ouvindo = false
                avisar("erro", error.toString())
            }
            override fun onResults(results: Bundle?) {
                ouvindo = false
                val texto = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: ""
                avisar("final", texto)
            }
            override fun onPartialResults(partialResults: Bundle?) {
                val texto = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: return
                avisar("parcial", texto)
            }
            override fun onEvent(eventType: Int, params: Bundle?) {}
        })
        val pedido = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR")
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, atividade.packageName)
        }
        r.startListening(pedido)
    }

    private fun encerrar() {
        reconhecedor?.let {
            try { it.cancel() } catch (_: Exception) {}
            try { it.destroy() } catch (_: Exception) {}
        }
        reconhecedor = null
        ouvindo = false
    }

    /** O reconhecimento toca "blim" ao abrir e fechar. Silencia só os sons de aviso (a batida fica). */
    private fun silenciar(ligar: Boolean) {
        if (silenciado == ligar) return
        try {
            val a = atividade.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val acao = if (ligar) AudioManager.ADJUST_MUTE else AudioManager.ADJUST_UNMUTE
            a.adjustStreamVolume(AudioManager.STREAM_NOTIFICATION, acao, 0)
            a.adjustStreamVolume(AudioManager.STREAM_SYSTEM, acao, 0)
            silenciado = ligar
        } catch (_: Exception) {
            // Modo Não Perturbe pode negar; sem problema, só vai tocar o blim.
        }
    }

    /** Salva a capa do EP em Imagens/Rimando. Devolve true se deu certo. */
    @JavascriptInterface
    fun salvarImagem(base64: String, nome: String): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return false
        return try {
            val bytes = Base64.decode(base64, Base64.DEFAULT)
            val valores = ContentValues().apply {
                put(MediaStore.Images.Media.DISPLAY_NAME, nome)
                put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Rimando")
                put(MediaStore.Images.Media.IS_PENDING, 1)
            }
            val resolver = atividade.contentResolver
            val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, valores) ?: return false
            resolver.openOutputStream(uri)?.use { it.write(bytes) } ?: return false
            valores.clear()
            valores.put(MediaStore.Images.Media.IS_PENDING, 0)
            resolver.update(uri, valores, null, null)
            true
        } catch (_: Exception) {
            false
        }
    }
}
