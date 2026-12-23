package in.periodicvice.field;
import java.net.*;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.spec.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import javax.crypto.*;
import javax.crypto.spec.*;

final class LanLink extends Thread {
 interface Listener {void event(String name,String value);}
 private static final int DEFAULT_PORT=38765;
 private static final int MAX_PLAIN_BYTES=78000;
 private static final int MAX_CIPHER_BYTES=80000;
 private static final int MAX_AUTH_ATTEMPTS=8;
 private static final long HOST_ACCEPT_WINDOW_MS=180000L;
 private static final int HANDSHAKE_TIMEOUT_MS=8000;

 private final Listener listener;
 private final boolean host;
 private final String invite;
 private final SecureRandom rng=new SecureRandom();
 private final ArrayBlockingQueue<byte[]> queue=new ArrayBlockingQueue<>(32);
 private final AtomicInteger queuedBytes=new AtomicInteger(0);
 private volatile boolean closed;
 private volatile Socket socket;
 private volatile ServerSocket server;
 private volatile Thread writer;

 LanLink(boolean host,String invite,Listener listener){
  this.host=host;
  this.invite=invite==null?"":invite;
  this.listener=listener;
 }

 int bufferedAmount(){return queuedBytes.get();}

 void send(String text){
  if(closed||text==null)return;
  byte[] utf8=text.getBytes(StandardCharsets.UTF_8);
  if(utf8.length==0||utf8.length>MAX_PLAIN_BYTES)return;
  boolean media=text.contains("\"type\":\"frame\"")||text.contains("\"type\":\"voice\"");
  if(media&&queuedBytes.get()>50000)return;
  if(queue.offer(utf8)){
   queuedBytes.addAndGet(utf8.length);
  }else if(!media){
   byte[] dropped=queue.poll();
   if(dropped!=null)queuedBytes.addAndGet(-dropped.length);
   if(queue.offer(utf8))queuedBytes.addAndGet(utf8.length);
  }
 }

 synchronized void shutdown(){
  closed=true;
  closeQuietly(server);
  closeQuietly(socket);
  if(writer!=null)writer.interrupt();
  queue.clear();
  queuedBytes.set(0);
 }

 private static void closeQuietly(Closeable c){
  if(c!=null)try{c.close();}catch(IOException ignored){}
 }

 private static byte[] hmac(byte[] key,byte[] data)throws Exception{
  Mac mac=Mac.getInstance("HmacSHA256");
  mac.init(new SecretKeySpec(key,"HmacSHA256"));
  return mac.doFinal(data);
 }

 private static byte[] hkdfExpand(byte[] prk,String label,int len)throws Exception{
  byte[] info=label.getBytes(StandardCharsets.UTF_8);
  byte[] input=new byte[info.length+1];
  System.arraycopy(info,0,input,0,info.length);
  input[info.length]=1;
  byte[] out=hmac(prk,input);
  return Arrays.copyOf(out,len);
 }

 private static byte[] makeNonce(byte[] prefix,long seq){
  ByteBuffer bb=ByteBuffer.allocate(12);
  bb.put(prefix,0,4);
  bb.putLong(seq);
  return bb.array();
 }

 private static void writePacket(DataOutputStream out,SecretKeySpec key,byte[] ivPrefix,byte[] aad,long seq,byte[] plain)throws Exception{
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.ENCRYPT_MODE,key,new GCMParameterSpec(128,makeNonce(ivPrefix,seq)));
  c.updateAAD(aad);
  byte[] buf=c.doFinal(plain);
  out.writeInt(buf.length);
  out.write(buf);
  out.flush();
 }

 private static byte[] readPacket(DataInputStream in,SecretKeySpec key,byte[] ivPrefix,byte[] aad,long seq)throws Exception{
  int n=in.readInt();
  if(n<16||n>MAX_CIPHER_BYTES)throw new IOException("Bad frame length");
  byte[] buf=new byte[n];
  in.readFully(buf);
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.DECRYPT_MODE,key,new GCMParameterSpec(128,makeNonce(ivPrefix,seq)));
  c.updateAAD(aad);
  return c.doFinal(buf);
 }

 private static InetAddress parseSiteLocalIpv4(String raw)throws IOException{
  String[] octs=raw.split("\\.",-1);
  if(octs.length!=4)throw new IOException("Invalid IPv4");
  byte[] addr=new byte[4];
  for(int i=0;i<4;i++){
   if(!octs[i].matches("[0-9]{1,3}"))throw new IOException("Invalid octet");
   int v=Integer.parseInt(octs[i]);
   if(v<0||v>255)throw new IOException("Octet out of range");
   addr[i]=(byte)v;
  }
  InetAddress inet=InetAddress.getByAddress(addr);
  if(!(inet instanceof Inet4Address)||!inet.isSiteLocalAddress())throw new IOException("Non-LAN IP");
  return inet;
 }

 private static final class SessionKeys {
  final SecretKeySpec txKey,rxKey;
  final byte[] txIv,rxIv,aad;
  SessionKeys(SecretKeySpec txKey,SecretKeySpec rxKey,byte[] txIv,byte[] rxIv,byte[] aad){
   this.txKey=txKey;this.rxKey=rxKey;this.txIv=txIv;this.rxIv=rxIv;this.aad=aad;
  }
 }

 private SessionKeys handshake(DataInputStream in,DataOutputStream out,byte[] secret)throws Exception{
  KeyPairGenerator kpg=KeyPairGenerator.getInstance("EC");
  kpg.initialize(new ECGenParameterSpec("secp256r1"),rng);
  KeyPair kp=kpg.generateKeyPair();
  byte[] myPub=kp.getPublic().getEncoded();
  byte[] myNonce=new byte[16];
  rng.nextBytes(myNonce);

  out.write(myNonce);
  out.writeShort(myPub.length);
  out.write(myPub);
  out.flush();

  byte[] peerNonce=new byte[16];
  in.readFully(peerNonce);
  int peerPubLen=in.readUnsignedShort();
  if(peerPubLen<32||peerPubLen>256)throw new IOException("Bad pubkey length");
  byte[] peerPubBytes=new byte[peerPubLen];
  in.readFully(peerPubBytes);

  PublicKey peerPub=KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(peerPubBytes));
  KeyAgreement ka=KeyAgreement.getInstance("ECDH");
  ka.init(kp.getPrivate());
  ka.doPhase(peerPub,true);
  byte[] ecdhSecret=ka.generateSecret();

  byte[] hostNonce=host?myNonce:peerNonce;
  byte[] guestNonce=host?peerNonce:myNonce;
  byte[] hostPub=host?myPub:peerPubBytes;
  byte[] guestPub=host?peerPubBytes:myPub;

  ByteArrayOutputStream transcript=new ByteArrayOutputStream();
  DataOutputStream ts=new DataOutputStream(transcript);
  ts.write(hostNonce);ts.write(guestNonce);
  ts.writeShort(hostPub.length);ts.write(hostPub);
  ts.writeShort(guestPub.length);ts.write(guestPub);
  byte[] transcriptBytes=transcript.toByteArray();

  byte[] ikm=new byte[ecdhSecret.length+secret.length];
  System.arraycopy(ecdhSecret,0,ikm,0,ecdhSecret.length);
  System.arraycopy(secret,0,ikm,ecdhSecret.length,secret.length);
  byte[] prk=hmac(transcriptBytes,ikm);
  Arrays.fill(ecdhSecret,(byte)0);
  Arrays.fill(ikm,(byte)0);

  SecretKeySpec h2gKey=new SecretKeySpec(hkdfExpand(prk,"h2g-key",16),"AES");
  SecretKeySpec g2hKey=new SecretKeySpec(hkdfExpand(prk,"g2h-key",16),"AES");
  byte[] h2gIv=hkdfExpand(prk,"h2g-iv",4);
  byte[] g2hIv=hkdfExpand(prk,"g2h-iv",4);
  byte[] aad=hkdfExpand(prk,"aad",32);
  Arrays.fill(prk,(byte)0);

  SessionKeys keys=host
   ?new SessionKeys(h2gKey,g2hKey,h2gIv,g2hIv,aad)
   :new SessionKeys(g2hKey,h2gKey,g2hIv,h2gIv,aad);

  writePacket(out,keys.txKey,keys.txIv,keys.aad,0L,(host?"host":"guest").getBytes(StandardCharsets.UTF_8));
  String confirm=new String(readPacket(in,keys.rxKey,keys.rxIv,keys.aad,0L),StandardCharsets.UTF_8);
  if(!(host?"guest":"host").equals(confirm))throw new IOException("Role mismatch");
  return keys;
 }

 public void run(){
  try{
   byte[] secret=new byte[8];
   DataInputStream in=null;
   DataOutputStream out=null;
   SessionKeys keys=null;

   if(host){
    rng.nextBytes(secret);
    StringBuilder hex=new StringBuilder(16);
    for(byte b:secret)hex.append(String.format(Locale.US,"%02x",b&255));
    server=new ServerSocket();
    server.setReuseAddress(true);
    server.bind(new InetSocketAddress(0),4);
    int boundPort=server.getLocalPort();
    List<String> codes=new ArrayList<>();
    for(NetworkInterface ni:Collections.list(NetworkInterface.getNetworkInterfaces())){
     if(!ni.isUp()||ni.isLoopback())continue;
     String niName=ni.getName().toLowerCase(Locale.US);
     if(niName.matches("^(rmnet|ccmni|tun|utun|ppp|dummy|v4-|pdp).*"))continue;
     for(InetAddress addr:Collections.list(ni.getInetAddresses())){
      if(addr instanceof Inet4Address&&addr.isSiteLocalAddress()){
       String code="LAN-"+addr.getHostAddress()+":"+boundPort+"-"+hex;
       if(niName.matches("^(wlan|ap|swlan).*"))codes.add(0,code);else codes.add(code);
      }
     }
    }
    if(codes.isEmpty())throw new IOException("No site-local IPv4 interface");
    if(closed)return;
    for(String code:codes)listener.event("invite",code);

    long deadline=System.currentTimeMillis()+HOST_ACCEPT_WINDOW_MS;
    int attempts=0;
    while(!closed&&attempts<MAX_AUTH_ATTEMPTS){
     long remaining=deadline-System.currentTimeMillis();
     if(remaining<=0)throw new IOException("Host accept timeout");
     server.setSoTimeout((int)Math.min(remaining,30000L));
     Socket candidate;
     try{candidate=server.accept();}
     catch(SocketTimeoutException ste){continue;}
     attempts++;
     try{
      if(!(candidate.getInetAddress() instanceof Inet4Address)||!candidate.getInetAddress().isSiteLocalAddress())
       throw new IOException("Rejected non-LAN peer");
      candidate.setTcpNoDelay(true);
      candidate.setSoTimeout(HANDSHAKE_TIMEOUT_MS);
      DataInputStream cin=new DataInputStream(new BufferedInputStream(candidate.getInputStream()));
      DataOutputStream cout=new DataOutputStream(new BufferedOutputStream(candidate.getOutputStream()));
      SessionKeys k=handshake(cin,cout,secret);
      socket=candidate;in=cin;out=cout;keys=k;
      closeQuietly(server);server=null;
      break;
     }catch(Exception badPeer){
      closeQuietly(candidate);
     }
    }
    if(keys==null)throw new IOException("No authenticated peer connected");
   }else{
    if(!invite.matches("LAN-[0-9]{1,3}(\\.[0-9]{1,3}){3}(:[0-9]{1,5})?-[a-f0-9]{16,32}"))throw new IOException("Bad invite format");
    String[] parts=invite.split("-");
    if(parts[2].length()!=16&&parts[2].length()!=32)throw new IOException("Bad invite secret");
    secret=new byte[parts[2].length()/2];
    String hostPort=parts[1];
    String ipPart=hostPort;
    int port=DEFAULT_PORT;
    int colon=hostPort.indexOf(':');
    if(colon>=0){
     ipPart=hostPort.substring(0,colon);
     port=Integer.parseInt(hostPort.substring(colon+1));
     if(port<1024||port>65535)throw new IOException("Bad port");
    }
    InetAddress addr=parseSiteLocalIpv4(ipPart);
    for(int i=0;i<secret.length;i++)secret[i]=(byte)Integer.parseInt(parts[2].substring(i*2,i*2+2),16);
    Socket s=new Socket();
    socket=s;
    s.connect(new InetSocketAddress(addr,port),7500);
    if(closed)return;
    s.setTcpNoDelay(true);
    s.setSoTimeout(HANDSHAKE_TIMEOUT_MS);
    in=new DataInputStream(new BufferedInputStream(s.getInputStream()));
    out=new DataOutputStream(new BufferedOutputStream(s.getOutputStream()));
    keys=handshake(in,out,secret);
   }

   Arrays.fill(secret,(byte)0);
   if(closed)return;
   socket.setSoTimeout(65000);
   final DataOutputStream fOut=out;
   final SessionKeys fKeys=keys;
   writer=new Thread(){public void run(){
    try{
     long seq=1L;
     while(!closed){
      byte[] payload=queue.take();
      queuedBytes.addAndGet(-payload.length);
      writePacket(fOut,fKeys.txKey,fKeys.txIv,fKeys.aad,seq++,payload);
     }
    }catch(Exception e){closeQuietly(socket);}
   }};
   writer.start();
   listener.event("ready","");
   long rxSeq=1L;
   while(!closed){
    byte[] payload=readPacket(in,keys.rxKey,keys.rxIv,keys.aad,rxSeq++);
    listener.event("data",new String(payload,StandardCharsets.UTF_8));
   }
  }catch(Exception e){
   if(!closed)listener.event("error","Check Wi-Fi, hotspot and invite. Host a fresh room and try again.");
  }finally{
   shutdown();
  }
 }
}
