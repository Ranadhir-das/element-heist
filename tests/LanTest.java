package in.periodicvice.field;
import java.util.concurrent.*;
public class LanTest {
 public static void main(String[] args)throws Exception{
  BlockingQueue<String> a=new LinkedBlockingQueue<>(),b=new LinkedBlockingQueue<>();
  LanLink h=new LanLink(true,"",(k,v)->a.add(k+v));h.start();
  String code=a.poll(4,TimeUnit.SECONDS);if(!code.startsWith("invite"))throw new Exception(code);
  LanLink g=new LanLink(false,code.substring(6),(k,v)->b.add(k+v));g.start();
  try{
   if(!"ready".equals(b.poll(5,TimeUnit.SECONDS)))throw new Exception("guest");
   while(a.peek()!=null&&a.peek().startsWith("invite"))a.take();
   if(!"ready".equals(a.poll(5,TimeUnit.SECONDS)))throw new Exception("host");
   for(int n:new int[]{100,3000,55000}){
    String s=new String(new char[n]).replace((char)0,'z');h.send(s);g.send(s);
    if(!("data"+s).equals(a.poll(3,TimeUnit.SECONDS))||!("data"+s).equals(b.poll(3,TimeUnit.SECONDS)))throw new Exception();
   }
   System.out.println("LAN both directions passed");
  }finally{h.shutdown();g.shutdown();}
 }
}
