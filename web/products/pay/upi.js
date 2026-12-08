// Parse only UPI payment URIs. Never navigate to or execute untrusted QR content.
const clean=(value,max)=>{if(value.length>max||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(value))throw Error('Invalid QR text');return value;};
export function parseUpi(raw) {
    if(typeof raw!=='string'||raw.length>8192)throw Error('Invalid UPI link');
    let u;try{u=new URL(raw.trim());}catch{throw Error('Invalid UPI link');}
    if(u.protocol!=='upi:'||u.hostname.toLowerCase()!=='pay'||u.username||u.password||u.port||u.hash||!['','/'].includes(u.pathname))throw Error('Not a supported UPI payment URI');
    for(const k of ['pa','pn','am','cu','tr','tn','mc','tid'])if(u.searchParams.getAll(k).length>1)throw Error('Ambiguous QR parameter: '+k);
    const address=u.searchParams.get('pa')||'';if(!/^[a-zA-Z0-9._-]{1,100}@[a-zA-Z0-9.-]{1,100}$/.test(address))throw Error('Invalid UPI address');
    const am=u.searchParams.get('am'),amount=am===null?null:Number(am);if(am!==null&&(!/^\d+(\.\d{1,2})?$/.test(am)||!Number.isFinite(amount)||amount<=0||amount>1e7))throw Error('Invalid amount');
    const currency=u.searchParams.get('cu')||'INR';if(currency!=='INR')throw Error('Only INR supported');
    const out={address,amount,name:clean(u.searchParams.get('pn')||'',150),currency};
    for(const [key,field,max] of [['tr','reference',150],['tn','note',200],['mc','merchantCode',20],['tid','transactionId',150]]){const value=u.searchParams.get(key);if(value!==null)out[field]=clean(value,max);}
    return out;
}
