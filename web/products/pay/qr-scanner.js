// Native detector first, local jsQR fallback. Frames remain on device.
let loading;
function software(){if(typeof globalThis.jsQR==='function')return Promise.resolve(globalThis.jsQR);if(!loading)loading=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/vendor/jsqr.js';let timer;const fail=()=>{clearTimeout(timer);script.remove();reject(Error('QR decoder unavailable. Paste the UPI link or try another browser.'));};script.onload=()=>{clearTimeout(timer);typeof globalThis.jsQR==='function'?resolve(globalThis.jsQR):fail();};script.onerror=fail;timer=setTimeout(fail,10000);document.head.append(script);}).catch(e=>{loading=null;throw e;});return loading;}
export function frameSize(width,height,max=1600){if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)throw Error('Image is not ready');const scale=Math.min(1,max/Math.max(width,height));return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))];}
export async function makeDecoder({Native=globalThis.BarcodeDetector,loadSoftware=software,makeCanvas=()=>document.createElement('canvas')}={}){
    let native=null;if(typeof Native==='function')try{const formats=Native.getSupportedFormats?await Native.getSupportedFormats():['qr_code'];if(formats.includes('qr_code'))native=new Native({formats:['qr_code']});}catch{}
    let fallback=null,canvas=null,fallbackFailed=false;
    if(!native)fallback=await loadSoftware();
    return async source=>{if(native)try{const results=await native.detect(source);if(results.length)return String(results[0].rawValue||'');}catch{native=null;}
        // If the native detector works but has no result, try software too. A missing optional fallback must not break native scans.
        if(fallbackFailed&&native)return '';try{fallback??=await loadSoftware();}catch(e){fallbackFailed=true;if(native)return '';throw e;}
        const [w,h]=frameSize(source.videoWidth||source.naturalWidth||source.width,source.videoHeight||source.naturalHeight||source.height);
        canvas??=makeCanvas();canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Image decoding is unavailable');ctx.drawImage(source,0,0,w,h);const frame=ctx.getImageData(0,0,w,h);return fallback(frame.data,w,h,{inversionAttempts:'attemptBoth'})?.data||'';
    };
}
export async function imageSource(file){if(!file||!file.type.startsWith('image/'))throw Error('Choose a QR image');if(file.size>12*1024*1024)throw Error('Choose an image under 12 MiB');if(typeof createImageBitmap==='function'){try{const bitmap=await createImageBitmap(file);return {source:bitmap,close:()=>bitmap.close()};}catch{}}
    const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();return {source:img,close:()=>URL.revokeObjectURL(url)};}catch{URL.revokeObjectURL(url);throw Error('Could not open image');}}
// Cancellation also covers a camera permission prompt that resolves after leaving the page.
export function cameraSession(){let generation=0,stream=null;return {begin(){this.stop();return generation;},active(token){return generation===token;},attach(token,next){if(generation!==token){next.getTracks().forEach(t=>t.stop());return false;}stream=next;return true;},stop(){generation++;stream?.getTracks().forEach(t=>t.stop());stream=null;},get stream(){return stream;}};}
