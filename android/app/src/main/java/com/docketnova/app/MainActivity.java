package com.docketnova.app;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import com.getcapacitor.BridgeActivity;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * "Share → Docket": files (PDF, Word, text, photos) and links shared from other apps are read here and
 * handed to the page, which attaches them to a new chat (lib/androidShare.ts). The page asks for the
 * item with window.DocketAndroid.takeShared(); if the app was already open it is also told with a
 * "docket:shared" event.
 */
public class MainActivity extends BridgeActivity {
    private static final int MAX_BYTES = 15 * 1024 * 1024;

    /** The shared item as JSON, until the page takes it. */
    private volatile String pendingShare = null;

    public class ShareBridge {
        @JavascriptInterface
        public String takeShared() {
            String s = pendingShare;
            pendingShare = null;
            return s;
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getBridge().getWebView().addJavascriptInterface(new ShareBridge(), "DocketAndroid");
        handleShare(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleShare(intent);
    }

    private void handleShare(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        // Reading a large file can take a moment: keep it off the UI thread.
        new Thread(() -> {
            String json = readShare(intent);
            if (json == null) return;
            pendingShare = json;
            runOnUiThread(() -> getBridge().getWebView().evaluateJavascript(
                "window.dispatchEvent(new Event('docket:shared'))", null));
        }).start();
    }

    private String readShare(Intent intent) {
        try {
            Uri uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri != null) {
                String name = displayName(uri);
                String type = getContentResolver().getType(uri);
                byte[] data = readAll(uri);
                if (data == null) {
                    toast("That file is too large. The limit is 15 MB.");
                    return null;
                }
                JSONObject o = new JSONObject();
                o.put("kind", "file");
                o.put("name", name != null ? name : "shared-document");
                o.put("type", type != null ? type : (intent.getType() != null ? intent.getType() : ""));
                o.put("data", Base64.encodeToString(data, Base64.NO_WRAP));
                return o.toString();
            }
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (text != null && !text.trim().isEmpty()) {
                JSONObject o = new JSONObject();
                o.put("kind", "text");
                o.put("text", text);
                return o.toString();
            }
        } catch (Exception e) {
            toast("Couldn't open what was shared.");
        }
        return null;
    }

    private String displayName(Uri uri) {
        try (Cursor c = getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) {
            // fall back to the last path segment
        }
        return uri.getLastPathSegment();
    }

    /** The file's bytes, or null if it is larger than MAX_BYTES. */
    private byte[] readAll(Uri uri) throws Exception {
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) throw new Exception("no stream");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[64 * 1024];
            int n;
            while ((n = in.read(buf)) != -1) {
                out.write(buf, 0, n);
                if (out.size() > MAX_BYTES) return null;
            }
            return out.toByteArray();
        }
    }

    private void toast(String message) {
        runOnUiThread(() -> Toast.makeText(this, message, Toast.LENGTH_LONG).show());
    }
}
