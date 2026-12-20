// اتصال لحظي بين الأجهزة (MQTT عبر سيرفر عام مجاني)
window.RT=(function(){
  const BROKERS=(window.RT_BROKERS||['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081/mqtt']);
  let cl=null,room='',subs={},onStatus=()=>{},bi=0;
  const T=t=>'ajgames/v1/'+room+'/'+t;
  function connect(r,cb){room=r;onStatus=cb||onStatus;start()}
  function start(){const url=BROKERS[bi%BROKERS.length];onStatus('wait');
    try{cl&&cl.end(true)}catch(e){}
    cl=mqtt.connect(url,{clientId:'aj'+Math.random().toString(16).slice(2,10),clean:true,connectTimeout:6000,reconnectPeriod:2500,keepalive:30});
    let ok=false;const to=setTimeout(()=>{if(!ok){bi++;start()}},8000);
    cl.on('connect',()=>{ok=true;clearTimeout(to);onStatus('on');for(const t in subs)cl.subscribe(T(t),{qos:1})});
    cl.on('close',()=>onStatus('off'));
    cl.on('message',(topic,buf)=>{const t=topic.slice(T('').length);let d;try{d=JSON.parse(buf.toString())}catch(e){return}(subs[t]||[]).forEach(f=>f(d))})}
  function on(t,f){(subs[t]=subs[t]||[]).push(f);if(cl&&cl.connected)cl.subscribe(T(t),{qos:1})}
  function pub(t,d,retain){if(!cl)return;cl.publish(T(t),JSON.stringify(d),{qos:1,retain:!!retain})}
  return {connect,on,pub};
})();
function qrSVG(text,size){const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),c=size/n;let p='';
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))p+=`M${(k*c).toFixed(2)},${(r*c).toFixed(2)}h${c.toFixed(2)}v${c.toFixed(2)}h-${c.toFixed(2)}z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#000"/></svg>`}
