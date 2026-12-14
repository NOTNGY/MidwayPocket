package local.midway.guide;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import android.view.View;

public final class Main extends Activity {
    private WebView page;
    private final ExecutorService writes = Executors.newSingleThreadExecutor();
    private void colors(boolean dark) {
        final int bg = dark ? 0xff101b22 : 0xfffffdf8;
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 :
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        page.setBackgroundColor(bg);
    }
    public final class Progress {
        private final AtomicFile file = new AtomicFile(new File(getFilesDir(),"heroes.json"));
        @JavascriptInterface public boolean isDark() {return getPreferences(MODE_PRIVATE).getBoolean("dark",false);}
        @JavascriptInterface public void setDark(boolean dark) {
            getPreferences(MODE_PRIVATE).edit().putBoolean("dark",dark).apply();
            runOnUiThread(() -> colors(dark));
        }
        @JavascriptInterface public void exitApp() {runOnUiThread(() -> finish());}
        @JavascriptInterface public synchronized String read() {
            try {
                if (file.getBaseFile().length()>1024) return "{}";
                return new String(file.readFully(),StandardCharsets.UTF_8);
            } catch (IOException ex) {return "{}";}
        }
        @JavascriptInterface public boolean save(String raw) {
            if(raw==null || raw.length()>1024)return false;
            byte[] data = raw.getBytes(StandardCharsets.UTF_8);
            if(data.length>1024)return false;
            if(writes.isShutdown())return false;
            writes.execute(() -> writeFile(data));
            return true;
        }
        private synchronized void writeFile(byte[] data) {
            FileOutputStream out = null;
            try {
                out=file.startWrite();
                out.write(data);
                file.finishWrite(out);
            } catch(IOException ex) {
                file.failWrite(out);
                runOnUiThread(() -> {if(!isDestroyed())page.evaluateJavascript("toast('记录保存失败')",null);});
            }
        }
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        page = new WebView(this);
        colors(getPreferences(MODE_PRIVATE).getBoolean("dark",false));
        page.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        WebSettings settings = page.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setBlockNetworkLoads(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false); // Android assets remain accessible.
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setGeolocationEnabled(false);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {return true;}
        });
        page.setLongClickable(false);
        page.addJavascriptInterface(new Progress(),"Handbook");
        page.setOnLongClickListener(v -> true);
        setContentView(page);
        page.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() {
        page.evaluateJavascript("window.goBack ? window.goBack() : true", result -> {
            if ("false".equals(result)) finish();
        });
    }
    @Override protected void onDestroy() {
        writes.shutdown();
        page.destroy();
        super.onDestroy();
    }
}
