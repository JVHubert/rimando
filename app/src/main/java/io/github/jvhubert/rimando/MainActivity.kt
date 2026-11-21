package io.github.jvhubert.rimando

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

/** Casca do jogo: um WebView com a página em assets/web e a ponte "Nativo" (microfone, salvar imagem). */
class MainActivity : ComponentActivity() {

    private lateinit var web: WebView
    private lateinit var ponte: Ponte
    private var aoResponderPermissao: ((Boolean) -> Unit)? = null

    private val pedido = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        aoResponderPermissao?.invoke(ok)
        aoResponderPermissao = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        val raiz = FrameLayout(this).apply { setBackgroundColor(Color.parseColor("#0f1216")) }
        web = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#0f1216"))
            overScrollMode = View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            isHapticFeedbackEnabled = false
            setOnLongClickListener { true }
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = true
            settings.setSupportZoom(false)
        }
        raiz.addView(web, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        setContentView(raiz)

        // Barras do sistema e teclado empurram o jogo, em vez de cobrir.
        ViewCompat.setOnApplyWindowInsetsListener(raiz) { v, insets ->
            val barras = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            val teclado = insets.getInsets(WindowInsetsCompat.Type.ime())
            v.setPadding(barras.left, barras.top, barras.right, maxOf(barras.bottom, teclado.bottom))
            WindowInsetsCompat.CONSUMED
        }

        ponte = Ponte(this, web)
        web.addJavascriptInterface(ponte, "Nativo")
        web.loadUrl("file:///android_asset/web/index.html")

        // Voltar: o jogo decide (sai da partida, volta ao início); se não há para onde voltar, fecha.
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("(window.__voltar ? window.__voltar() : false)") { r ->
                    if (r != "true") { isEnabled = false; onBackPressedDispatcher.onBackPressed() }
                }
            }
        })
    }

    fun temMicrofone() =
        ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

    fun pedirMicrofone(retorno: (Boolean) -> Unit) {
        aoResponderPermissao = retorno
        pedido.launch(Manifest.permission.RECORD_AUDIO)
    }

    override fun onPause() {
        super.onPause()
        ponte.parar()
        web.onPause()
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
    }

    override fun onDestroy() {
        ponte.destruir()
        web.destroy()
        super.onDestroy()
    }
}
