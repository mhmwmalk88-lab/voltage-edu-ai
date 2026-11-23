package com.voltage.eduai;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import android.content.SharedPreferences;

import com.chaquo.python.Python;
import com.chaquo.python.android.AndroidPlatform;
import com.chaquo.python.PyObject;

public class MainActivity extends Activity {

    private final Handler handler = new Handler(Looper.getMainLooper());
    private WebView webView;
    private int attempts = 0;
    private boolean pageLoaded = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        SharedPreferences prefs =
            getSharedPreferences("voltage_settings", MODE_PRIVATE);

        String savedKey = prefs.getString("gemini_key", "");

        if (savedKey.isEmpty()) {
            askForKey(prefs);
        } else {
            startApplication(savedKey);
        }
    }

    private void askForKey(SharedPreferences prefs) {
        EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setHint("Gemini API Key");
        input.setInputType(129);

        new AlertDialog.Builder(this)
            .setTitle("VOLTAGE EDU AI")
            .setMessage("أدخل مفتاح Gemini لتفعيل الشرح بالذكاء الاصطناعي. يمكنك المتابعة بدونه.")
            .setView(input)
            .setCancelable(false)
            .setPositiveButton("حفظ وتشغيل", (dialog, which) -> {
                String key = input.getText().toString().trim();
                prefs.edit().putString("gemini_key", key).apply();
                startApplication(key);
            })
            .setNegativeButton("تشغيل بدون AI", (dialog, which) -> {
                startApplication("");
            })
            .show();
    }

    private void startApplication(String apiKey) {
        showSplash();

        try {
            if (!Python.isStarted()) {
                Python.start(new AndroidPlatform(this));
            }

            Python py = Python.getInstance();
            PyObject environment = py.getModule("os").get("environ");

            environment.callAttr(
                "__setitem__",
                "VOLTAGE_DATA_DIR",
                getFilesDir().getAbsolutePath()
            );

            if (!apiKey.isEmpty()) {
                environment.callAttr("__setitem__", "GEMINI_API_KEY", apiKey);
            }

            new Thread(() -> {
                try {
                    py.getModule("app").callAttr("start_server");
                } catch (Exception e) {
                    android.util.Log.e("VOLTAGE_EDU", "Flask startup failed", e);
                    handler.post(() ->
                        Toast.makeText(
                            this,
                            "تعذر تشغيل السيرفر: " + e.getMessage(),
                            Toast.LENGTH_LONG
                        ).show()
                    );
                }
            }).start();

            handler.postDelayed(this::openLocalApp, 1800);

        } catch (Exception e) {
            Toast.makeText(
                this,
                "Python startup error: " + e.getMessage(),
                Toast.LENGTH_LONG
            ).show();
        }
    }

    private void showSplash() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setBackgroundColor(Color.rgb(7, 18, 37));

        android.widget.ImageView logo =
            new android.widget.ImageView(this);
        logo.setImageResource(R.drawable.voltage_logo);
        logo.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);

        LinearLayout.LayoutParams logoParams =
            new LinearLayout.LayoutParams(240, 240);
        logoParams.bottomMargin = 18;
        layout.addView(logo, logoParams);

        TextView title = new TextView(this);
        title.setText("VOLTAGE EDU AI");
        title.setTextColor(Color.rgb(0, 229, 255));
        title.setTextSize(27);
        title.setTypeface(Typeface.DEFAULT_BOLD);

        TextView subtitle = new TextView(this);
        subtitle.setText("YOUR SMART LEARNING EXPERIENCE");
        subtitle.setTextColor(Color.LTGRAY);
        subtitle.setTextSize(11);
        subtitle.setGravity(Gravity.CENTER);
        subtitle.setPadding(0, 12, 0, 25);

        ProgressBar progress = new ProgressBar(this);
        progress.setIndeterminate(true);

        layout.addView(title);
        layout.addView(subtitle);
        layout.addView(progress);

        setContentView(layout);
    }

    private void openLocalApp() {
        if (isFinishing()) return;

        webView = new WebView(this);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setDatabaseEnabled(true);
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                pageLoaded = true;
            }

            @Override
            public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                android.webkit.WebResourceError error
            ) {
                if (request.isForMainFrame() && !pageLoaded) {
                    retryLoading();
                }
            }
        });

        setContentView(webView);
        retryLoading();
    }

    private void retryLoading() {
        if (webView == null || pageLoaded || attempts >= 30) return;

        attempts++;
        webView.postDelayed(() -> {
            if (pageLoaded) return;
            webView.loadUrl("http://127.0.0.1:5000");
            if (!pageLoaded) retryLoading();
        }, 1000);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
