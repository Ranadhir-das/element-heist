package in.periodicvice.field;
import android.app.Activity;
import android.content.*;
import android.os.*;
import android.util.Base64;
import android.webkit.*;
import android.Manifest;
import android.content.pm.PackageManager;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

public final class Field extends Activity {
 private WebView web;
 private volatile LanLink active;
 private volatile boolean destroyed;
 private volatile boolean backHandled;
 private PermissionRequest pending;
 private byte[] gameBytes;
 private Map<String,String> htmlHeaders;
 private OnBackInvokedCallback backCallback;
 private static final String ORIGIN="https://game.invalid";

 public final class Bridge {
  @JavascriptInterface public synchronized void close(){
   LanLink old=active;active=null;
   if(old!=null)old.shutdown();
  }
  @JavascriptInterface public void send(String s){
   if(s==null)return;
   LanLink l=active;
   if(l!=null)l.send(s);
  }
  @JavascriptInterface public int bufferedAmount(){
   LanLink l=active;
   return l!=null?l.bufferedAmount():0;
  }
  @JavascriptInterface public void setBackHandled(final boolean handled){
   backHandled=handled;
   if(Build.VERSION.SDK_INT>=33){
    runOnUiThread(new Runnable(){public void run(){updateBackCallback();}});
   }
  }
  @JavascriptInterface public boolean copyInvite(String text){
   if(text==null||text.length()>160||!(text.startsWith("LAN-")||text.startsWith("EH-")||text.startsWith("SQ-")||text.startsWith("https://")))return false;
   try{
    ClipboardManager cm=(ClipboardManager)getSystemService(Context.CLIPBOARD_SERVICE);
    if(cm==null)return false;
    ClipData clip=ClipData.newPlainText("Element Heist Invite",text);
    if(Build.VERSION.SDK_INT>=33){
     PersistableBundle extras=new PersistableBundle();
     extras.putBoolean(ClipDescription.EXTRA_IS_SENSITIVE,true);
     clip.getDescription().setExtras(extras);
    }
    cm.setPrimaryClip(clip);
    return true;
   }catch(Exception e){return false;}
  }
  @JavascriptInterface public synchronized void start(boolean host,String code){
   close();
   if(!host&&code==null)return;
   active=new LanLink(host,code==null?"":code,new LanLink.Listener(){
    public void event(final String k,final String v){
     final LanLink identity=(LanLink)Thread.currentThread();
     if(destroyed)return;
     web.post(new Runnable(){public void run(){
      if(!destroyed&&active==identity){
       web.evaluateJavascript(
        "window.__fieldEvent&&window.__fieldEvent("+org.json.JSONObject.quote(k)+","+org.json.JSONObject.quote(v)+")",
        null
       );
      }
     }});
    }
   });
   active.start();
  }
 }

 private final Bridge bridge=new Bridge();

 private void loadAssetsAndHeaders(){
  try(InputStream in=getAssets().open("game.html");ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[16384];int r;
   while((r=in.read(buf))!=-1)out.write(buf,0,r);
   gameBytes=out.toByteArray();
  }catch(IOException e){
   gameBytes=null;
  }
  Map<String,String> h=new HashMap<>();
  String scriptSrc="'unsafe-inline' 'wasm-unsafe-eval' blob:";
  if(gameBytes!=null){
   String html=new String(gameBytes,StandardCharsets.UTF_8);
   String startTag="<script type=\"module\">";
   int s=html.indexOf(startTag);
   int e=html.lastIndexOf("</script>");
   if(s>=0&&e>s+startTag.length()){
    try{
     byte[] digest=MessageDigest.getInstance("SHA-256")
      .digest(html.substring(s+startTag.length(),e).getBytes(StandardCharsets.UTF_8));
     scriptSrc="'sha256-"+Base64.encodeToString(digest,Base64.NO_WRAP)+"' 'wasm-unsafe-eval' blob:";
    }catch(Exception ignored){}
   }
  }
  h.put("Content-Security-Policy",
   "default-src 'none'; script-src "+scriptSrc+"; style-src 'unsafe-inline'; "+
   "img-src data: blob:; media-src blob:; connect-src https: wss:; "+
   "object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  h.put("X-Content-Type-Options","nosniff");
  h.put("Referrer-Policy","no-referrer");
  htmlHeaders=h;
 }

 private void updateBackCallback(){
  if(Build.VERSION.SDK_INT<33||destroyed)return;
  OnBackInvokedDispatcher d=getOnBackInvokedDispatcher();
  if(backHandled&&backCallback==null){
   backCallback=new OnBackInvokedCallback(){
    @Override public void onBackInvoked(){
     if(!destroyed)web.evaluateJavascript("window.dispatchEvent(new Event('fieldback'))",null);
    }
   };
   d.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT,backCallback);
  }else if(!backHandled&&backCallback!=null){
   d.unregisterOnBackInvokedCallback(backCallback);
   backCallback=null;
  }
 }

 @Override protected void onCreate(Bundle state){
  super.onCreate(state);
  loadAssetsAndHeaders();
  web=new WebView(this);
  setContentView(web);
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);
  settings.setAllowContentAccess(false);
  settings.setGeolocationEnabled(false);
  settings.setDatabaseEnabled(false);
  settings.setMediaPlaybackRequiresUserGesture(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    android.net.Uri u=r.getUrl();
    String url=u.toString();
    if((ORIGIN+"/").equals(url)&&gameBytes!=null){
     return new WebResourceResponse("text/html","UTF-8",200,"OK",htmlHeaders,new ByteArrayInputStream(gameBytes));
    }
    // Allow HTTPS API / cloud-save / lobby / PeerJS calls to external HTTPS servers (e.g. Render)
    if("https".equals(u.getScheme())&&!"game.invalid".equals(u.getHost())){
     return null;
    }
    return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",Collections.<String,String>emptyMap(),new ByteArrayInputStream(new byte[0]));
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public void onPermissionRequest(PermissionRequest req){
    String[] resources=req.getResources();
    if(!ORIGIN.equals(req.getOrigin().toString().replaceAll("/$",""))||pending!=null||resources.length!=1||!PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0])){
     req.deny();return;
    }
    if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED){
     req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
    }else{
     pending=req;
     requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},11);
    }
   }
   @Override public void onPermissionRequestCanceled(PermissionRequest req){if(pending==req)pending=null;}
  });
  web.addJavascriptInterface(bridge,"FieldLan");
  web.loadUrl(ORIGIN+"/");
 }

 @SuppressWarnings("deprecation")
 @Override public void onBackPressed(){
  if(backHandled&&!destroyed){
   web.evaluateJavascript("window.dispatchEvent(new Event('fieldback'))",null);
   return;
  }
  super.onBackPressed();
 }

 @Override public void onRequestPermissionsResult(int code,String[] p,int[] results){
  super.onRequestPermissionsResult(code,p,results);
  if(code==11&&pending!=null){
   if(results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED)pending.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
   else pending.deny();
   pending=null;
  }
 }

 @Override protected void onPause(){
  if(pending==null&&!destroyed)web.evaluateJavascript("window.dispatchEvent(new Event('fieldpause'))",null);
  web.onPause();
  super.onPause();
 }
 @Override protected void onResume(){super.onResume();web.onResume();}
 @Override protected void onDestroy(){
  destroyed=true;
  if(Build.VERSION.SDK_INT>=33&&backCallback!=null){
   getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
   backCallback=null;
  }
  bridge.close();
  web.destroy();
  super.onDestroy();
 }
}
