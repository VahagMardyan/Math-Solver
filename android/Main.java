package org.mathsolver.calculator;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;
public class Main extends Activity {
 private static boolean isBundledAsset(String path) {
  return path.equals("/index.html")
    || path.matches("/(UI|Guide|Languages|Engine|Parser|Calculus|Algebra|Relations|Graph|Matrices|Statistics|Series|Interpolation|History|Logic|Conversion)/[a-zA-Z0-9_-]+[.](js|css|json|py)")
    || path.matches("/Vendor/(Pyodide|MathLive|jStat)/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*[.](js|wasm|json|zip|whl)")
    || path.matches("/Vendor/MathLive/fonts/[a-zA-Z0-9_-]+[.]woff2");
 }
 public void onCreate(Bundle state){
  super.onCreate(state);
  WebView view=new WebView(this);
  setContentView(view);
  view.getSettings().setJavaScriptEnabled(true);
  view.addJavascriptInterface(new Object(){
   @JavascriptInterface public boolean copy(final String text){
    if(text==null || text.length()>450000)return false;
    try{
     android.content.ClipboardManager clipboard=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
     clipboard.setPrimaryClip(android.content.ClipData.newPlainText("Math",text));
     return true;
    }catch(RuntimeException e){return false;}
   }
  },"MathClipboard");
  view.getSettings().setDomStorageEnabled(true);
  view.getSettings().setAllowFileAccess(false);
  view.getSettings().setAllowContentAccess(false);
  view.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    String path=req.getUrl().getPath();
    if("appassets.androidplatform.net".equals(req.getUrl().getHost()) && path!=null && isBundledAsset(path)){
     String mime=path.endsWith(".woff2")?"font/woff2":path.endsWith(".css")?"text/css":path.endsWith(".html")?"text/html":path.endsWith(".js")?"application/javascript":path.endsWith(".wasm")?"application/wasm":path.endsWith(".json")?"application/json":"application/octet-stream";
     try{return new WebResourceResponse(mime,null,getAssets().open(path.substring(1)));}catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  view.loadUrl("https://appassets.androidplatform.net/index.html");
 }
}
