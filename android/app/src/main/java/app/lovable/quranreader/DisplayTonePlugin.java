package app.lovable.quranreader;

import android.content.Context;
import android.graphics.ColorMatrix;
import android.graphics.ColorMatrixColorFilter;
import android.graphics.Paint;
import android.view.View;
import android.webkit.WebView;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Removes a yellow cast some phone screens add to the app (not to Chrome, and not visible in
 * screenshots, so the page's own colors are right). The user picks the strength; it is applied
 * to the finished picture of the WebView, so sizes and layout cannot change. Level 0 is off.
 */
@CapacitorPlugin(name = "DisplayTone")
public class DisplayTonePlugin extends Plugin {
    private static final String PREFS = "display_tone";
    private static final String KEY = "level";
    private static final int MAX = 5;

    static int savedLevel(Context context) {
        return Math.max(0, Math.min(MAX,
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(KEY, 0)));
    }

    static void apply(Context context, WebView webView) {
        int level = savedLevel(context);
        if (level <= 0) {
            webView.setLayerType(View.LAYER_TYPE_NONE, null);
            return;
        }
        // Correct the warm channels without desaturating the authored green/gold artwork.
        // A screen's tint cannot be measured by WebView: keep this user-controlled, 0 = off.
        ColorMatrix matrix = new ColorMatrix();
        matrix.postConcat(new ColorMatrix(new float[] {
            1f - 0.028f * level, 0, 0, 0, 0,
            0, 1f - 0.014f * level, 0, 0, 0,
            0, 0, 1f, 0, 0,
            0, 0, 0, 1, 0,
        }));
        Paint paint = new Paint();
        paint.setColorFilter(new ColorMatrixColorFilter(matrix));
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, paint);
    }

    @PluginMethod
    public void get(PluginCall call) {
        JSObject result = new JSObject();
        result.put("level", savedLevel(getContext()));
        call.resolve(result);
    }

    @PluginMethod
    public void set(PluginCall call) {
        int level = Math.max(0, Math.min(MAX, call.getInt("level", 0)));
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(KEY, level).apply();
        getActivity().runOnUiThread(() -> {
            if (getBridge() == null || getBridge().getWebView() == null) {
                call.reject("Display is not ready");
                return;
            }
            apply(getContext(), getBridge().getWebView());
            call.resolve();
        });
    }
}
