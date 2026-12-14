const crypto=require('crypto');
const {generateSecret,createToken,verifyToken,getCurrentSlot}=require('./src/services/qrService');
const {createFaceToken,verifyFaceToken,createScanToken,verifyScanToken}=require('./src/services/securityService');
const T=15, start=Date.now()-600000; // phiên bắt đầu 10 phút trước
const session={_id:'665f1c2a9b1e4a0012345678',secret:generateSecret(),startedAt:new Date(start)};
const now=Date.now(); const cur=getCurrentSlot(T,start,now);
const res={};
function run(name,n,fn){let ok=0;for(let i=0;i<n;i++){if(fn(i))ok++;}res[name]={n,ok};}
// 1. hợp lệ khe hiện tại
run('valid_current',1000,()=>verifyToken(createToken(session._id,session.secret,cur),session,T,now).valid);
// 2. khe liền trước
run('valid_prev',1000,()=>verifyToken(createToken(session._id,session.secret,cur-1),session,T,now).valid);
// 3. khe cũ 2..40 khe (hết hạn)
run('expired_reject',1000,(i)=>!verifyToken(createToken(session._id,session.secret,Math.max(0,cur-2-(i%38))),session,T,now).valid);
// 4. khe tương lai
run('future_reject',1000,(i)=>!verifyToken(createToken(session._id,session.secret,cur+1+(i%10)),session,T,now).valid);
// 5. sai chữ ký (đổi 1 ký tự)
run('tamper_sig_reject',1000,(i)=>{const t=createToken(session._id,session.secret,cur);const [p,s]=t.split('.');const k=i%s.length;const c=s[k]==='A'?'B':'A';return !verifyToken(p+'.'+s.slice(0,k)+c+s.slice(k+1),session,T,now).valid;});
// 6. tự tạo token bằng khóa sai
run('wrong_key_reject',1000,()=>!verifyToken(createToken(session._id,generateSecret(),cur),session,T,now).valid);
// 7. sửa chỉ số khe trong payload giữ chữ ký cũ
run('slot_edit_reject',1000,(i)=>{const t=createToken(session._id,session.secret,cur-5);const s=t.split('.')[1];const p=Buffer.from(session._id+'.'+cur,'utf8').toString('base64url');return !verifyToken(p+'.'+s,session,T,now).valid;});
// 8. token buổi khác
run('other_session_reject',1000,()=>{const o={_id:'665f1c2a9b1e4a00aaaaaaaa',secret:generateSecret(),startedAt:session.startedAt};return !verifyToken(createToken(o._id,o.secret,cur),session,T,now).valid;});
// 9. định dạng rác
const junk=['',null,undefined,'abc','a.b.c','....','%%%.%%%',Buffer.from('x.y').toString('base64url')+'.zz'];
run('malformed_reject',junk.length,(i)=>!verifyToken(junk[i],session,T,now).valid);
// 10. biên khe: sau T giây token cũ còn hiệu lực bao lâu
let acc=[];for(let off=0;off<=60;off++){const t=createToken(session._id,session.secret,cur);const v=verifyToken(t,session,T,now+off*1000);acc.push(v.valid);}
const firstInvalid=acc.indexOf(false);
// 11. scanToken/faceToken
const dev='dev-12345678';
const st=createScanToken(session._id,dev,session.secret,'BLINK',now,0);
res.scan_valid=verifyScanToken(st,session._id,dev,session.secret,now+89000).valid;
res.scan_expired=!verifyScanToken(st,session._id,dev,session.secret,now+91000).valid;
res.scan_otherdevice=!verifyScanToken(st,session._id,'dev-other-999',session.secret,now+1000).valid;
const ft=createFaceToken(session._id,dev,session.secret,now);
res.face_valid=verifyFaceToken(ft,session._id,dev,session.secret,now+179000).valid;
res.face_expired=!verifyFaceToken(ft,session._id,dev,session.secret,now+181000).valid;
// 12. hiệu năng xác thực
const toks=[];for(let i=0;i<20000;i++)toks.push(createToken(session._id,session.secret,cur));
let t0=process.hrtime.bigint();let c=0;for(const t of toks){if(verifyToken(t,session,T,now).valid)c++;}
let t1=process.hrtime.bigint();
const perUs=Number(t1-t0)/1000/toks.length;
// token length
const tl=createToken(session._id,session.secret,cur).length;
// 13. entropy/độ dài khoá
console.log(JSON.stringify({res,firstInvalidOffsetSec:firstInvalid,verifyMicrosPerToken:perUs.toFixed(1),verified:c,tokenLen:tl,secretBytes:Buffer.from(session.secret,'hex').length,node:process.version},null,1));
