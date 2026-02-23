import type { BotSignals } from "../types/bot-management";

(
    ()=>{
        const cookieManager = {
            set:(name:string,value:string,hours:number)=>{
                const d = new Date();
                d.setTime(d.getTime() + (60*60*1000*hours));
                document.cookie = `${name}=${value};expires=${d.toUTCString()};path=/;SameSite=Strict`;
            },
            get:(name:string)=>{
              const value = document.cookie.match('(^|;) ?' + name + '=([^;]*)(;|$)');
              return value? value[2] : null;
            }
        }
        const config ={
            API_URL_VERIFY_HUMAN : "http://127.0.0.1:4000/api/v1/bot-detection/verify",
            API_URL_VERIFY_CHALLENGE : "http://127.0.0.1:4000/api/v1/verify-challenge",
            CHALLANGE_URL : "https://verify.cynoguard.com/h/verify",
            API_URL_VERIFY_SESSION_TOKEN:"http://127.0.0.1:4000/api/v1/verify-session",
            API_URL_RETAKE_CHALLENGE:"http://127.0.0.1:4000/api/v1/retake-challenge"
        }

        const getCanvasFingerprint = ()=>{
            
                const canvas = document.createElement("canvas");
                const ctx2d = canvas.getContext("2d");

                const webgl = (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")) as WebGLRenderingContext;
                
                let canvasFp = "n/a";
                let webglFp:{vendor?:string,render?:string} | string = "n/a";

                // Canvas Fingerprints
                if(ctx2d){
                    ctx2d.font = "14px Arial";
                    ctx2d.fillText("Cynoguard_Detection",10,10);
                    canvasFp = canvas.toDataURL().slice(-50);
                }

                // WebGL Fingerprints
                if(webgl){
                   const dbg = webgl.getExtension("WEBGL_debug_renderer_info");
                   if(dbg){
                     webglFp = {
                          vendor:webgl.getParameter(dbg.UNMASKED_VENDOR_WEBGL),
                          render:webgl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),
                     }
                   }
                }

                

                return {
                    canavas2d : !!ctx2d,
                    webgl:!!webgl,
                    canvasFp,
                    webglFp
                }
                
           
        }
        

        const {canavas2d,webgl,canvasFp,webglFp} = getCanvasFingerprint();
        
        const collectSignals = ():BotSignals =>{
            return{
                ua:navigator.userAgent,
                webdriver: navigator.webdriver,
                languages: navigator.languages,
                platform: navigator.platform,
                // Detect headless Chrome
                isHeadless: /HeadlessChrome/.test(navigator.userAgent) || navigator.webdriver,
                hardwareConcurrency: navigator.hardwareConcurrency || 0,
                canvas:canavas2d,
                webgl:webgl,
                webglFp,
                canvasFp,
                mem: (navigator as any).deviceMemory || 0,
                ts: Date.now(),
            }
        }

       const showVerificationDialog = (challenge: any,token:string) => {
     const div = document.createElement("div");
     div.id = "cynoguard-root";

     div.innerHTML = `
    <div class="cg-overlay">
        <div class="cg-box">
            <div class="cg-logo">
                <div class="cg-shield-icon">
                     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0070f3" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                </div>
            </div>
            <h2 class="cg-title">Verify Your Session</h2>
            <p class="cg-desc">  We’re confirming this request to protect your session from automated abuse.</p>
            
            <div class="cg-status-row">
                <span class="cg-pulse"></span>
                <span class="cg-status-text">System awaiting validation</span>
            </div>

            <div class="cg-challenge">
                <div class="cg-challenge-container">
                    <div class="cg-challenge-label">VERIFICATION CONTEXT</div>
                    <div class="cg-challenge-text"></div>
                </div>
                <p class="cg-instruction-sub">Identify and enter the <span id="cg-condition-highlight"></span> word above.</p>
            </div>

            <div class="cg-challenge-input">
                <input id="cg-answer" type="text" autocomplete="off" required placeholder="Type the required word..."/>
            </div>
            
            <button id="cg-btn">
                <span>Verify Identity</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>
            </button>

            <p class="cg-challenge-status">Verification failed, please retake challenge</p>

             <button id="cg-btn-complete">
                <span>Submit Verification</span>
            </button>
            
            <div class="cg-footer">
                Protected by <span class="cg-brand">Cynoguard Inc.</span>
            </div>
            <div class="cg-footer-features">
            <span> SOC2 • GDPR Ready</span>
            </div>
        </div>
    </div>
    `;

    const style = document.createElement("style");
    style.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap');

    .cg-overlay {
        position: fixed; inset: 0;
        background: rgba(0, 0, 0, 0.8); backdrop-filter: blur(12px);
        z-index: 2147483647; display: flex; align-items: center; justify-content: center;
        font-family: 'Inter', sans-serif;
    }

    .cg-box {
        background: #09090b; border: 1px solid #27272a;
        padding: 32px; border-radius: 12px; width: 100%; max-width: 400px;
        text-align: center; color: #fafafa; box-shadow: 0 20px 40px rgba(0,0,0,0.4);
    }

    .cg-shield-icon {
        width: 48px; height: 48px; background: rgba(0, 112, 243, 0.1);
        border-radius: 10px; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;
    }

    .cg-title { font-size: 20px; font-weight: 600; margin: 0 0 8px; letter-spacing: -0.02em; }
    .cg-desc { font-size: 12px; color: #a1a1aa; line-height: 1.5; margin-bottom: 24px; }

    .cg-status-row {
        display: inline-flex; align-items: center; gap: 8px;
        background: #18181b; padding: 6px 12px; border-radius: 6px; margin-bottom: 24px;
        border: 1px solid #27272a;
    }

    .cg-status-text { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #0070f3; letter-spacing: 0.05em; }

    /* Enterprise Challenge Container */
    .cg-challenge { display: none; margin-bottom: 20px; text-align: left; }
    .cg-challenge-container {
        background: #000; border: 1px solid #27272a; border-radius: 8px; padding: 16px;
        margin-bottom: 12px; position: relative;
    }
    .cg-challenge-label {
        font-family: 'JetBrains Mono', monospace; font-size: 9px; color: #52525b;
        position: absolute; top: 6px; left: 12px;
    }
    .cg-challenge-text {
        font-family: 'JetBrains Mono', monospace; font-size: 14px; color: #e4e4e7;
        margin-top: 10px; word-break: break-all; line-height: 1.4;
    }
    .cg-instruction-sub { font-size: 13px; color: #71717a; text-align: center; }
    #cg-condition-highlight { color: #fff; font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }

    .cg-challenge-input { display: none; margin-bottom: 16px; }
    .cg-challenge-input input {
        width: 100%; height: 44px; background: #18181b; border: 1px solid #27272a;
        border-radius: 6px; padding: 0 16px; color: #fff; font-size: 14px; transition: all 0.2s;
    }
    .cg-challenge-input input:focus { border-color: #0070f3; outline: none; box-shadow: 0 0 0 2px rgba(0, 112, 243, 0.2); }
    .cg-challenge-status{
        display: none; color: #ef4444; font-size: 12px; margin-top: 8px; margin-bottom: 4px;}
    #cg-btn, #cg-btn-complete {
        width: 100%; background: #fff; color: #000; border: none; height: 40px;
        border-radius: 6px; font-weight: 600; font-size: 14px; cursor: pointer;
        display: flex; align-items: center; justify-content: center; gap: 8px; transition: opacity 0.2s;
    }
    #cg-btn:hover, #cg-btn-complete:hover { background: #e4e4e7; }
    #cg-btn-complete { display: none; background: #fff;  }
    #cg-btn-complete:hover { background: ##e4e4e7; }

    .cg-footer { margin-top: 24px; font-size: 11px; color: #52525b; }
    .cg-footer-features {margin-top: 6px; font-size: 11px; color: #52525b; }
    .cg-brand { color: #71717a; font-weight: 600; }
    
    @keyframes cg-pulse-anim {
        0% { box-shadow: 0 0 0 0 rgba(0, 112, 243, 0.4); }
        70% { box-shadow: 0 0 0 8px rgba(0, 112, 243, 0); }
        100% { box-shadow: 0 0 0 0 rgba(0, 112, 243, 0); }
    }
    .cg-pulse { width: 6px; height: 6px; background: #0070f3; border-radius: 50%; animation: cg-pulse-anim 2s infinite; }
    `;

    // Logic to populate the text
    const challengeText = div.querySelector(".cg-challenge-text") as HTMLElement;
    const conditionHighlight = div.querySelector("#cg-condition-highlight") as HTMLElement;

    if (challenge && challengeText && conditionHighlight) {
        challengeText.innerText = `"${challenge.context}"`;
        conditionHighlight.innerText = `${challenge.condition}`;
    }

    document.body.append(div, style);

    // Button Logic
    const btn = div.querySelector("#cg-btn") as HTMLButtonElement;
    btn.onclick = () => {
        (div.querySelector(".cg-challenge") as HTMLElement).style.display = "block";
        (div.querySelector(".cg-challenge-input") as HTMLElement).style.display = "block";
        (div.querySelector(".cg-status-row") as HTMLElement).style.display = "none";
        (div.querySelector("#cg-btn-complete") as HTMLElement).style.display = "flex";
        btn.style.display = "none";
    };

    const btn_complete = div.querySelector("#cg-btn-complete") as HTMLButtonElement;
    btn_complete.onclick = async()=>{
       const res = await fetch(config.API_URL_VERIFY_CHALLENGE,{
        method:"POST",
        headers:{
            "Content-Type":"application/json",
            "x-api-key":"my-api",
            "Authorization":`Bearer ${token}`
        },
        body:JSON.stringify({
            answer: (div.querySelector("#cg-answer") as HTMLInputElement).value
        }),
       });

       const result  = await res.json();
       console.log(result)

       if(result.status === "success" && result.data.challenge_verified === true){
         console.log(result)
         div.remove();
         cookieManager.set("cg_human_verified",result.data.cookies.token,72);
       }else{
          (div.querySelector(".cg-challenge") as HTMLElement).style.display = "none";
          (div.querySelector(".cg-challenge-input") as HTMLElement).style.display = "none";
          (div.querySelector("#cg-btn-complete") as HTMLElement).innerText = "Retake Challenge";
          (div.querySelector(".cg-challenge-status") as HTMLElement).style.display = "block";
            btn_complete.onclick = async()=>{
                console.log(result.data)
                  const res = await fetch(config.API_URL_RETAKE_CHALLENGE,{
                    method:"GET",
                    keepalive:true,
                    headers:{
                        "Content-Type":"application/json",
                        "Authorization":`Bearer ${result.data.challenge.retake_token}`,
                    }
                });

                const retakeData  = await res.json();

                if(retakeData.status === "success"){
                    const newChallenge = retakeData.data.challenge;
                    if (newChallenge && challengeText && conditionHighlight) {
                        (div.querySelector(".cg-challenge") as HTMLElement).style.display = "block";
                        (div.querySelector(".cg-challenge-input") as HTMLElement).style.display = "block";
                        (div.querySelector(".cg-challenge-status") as HTMLElement).style.display = "none";
                        (div.querySelector("#cg-btn-complete") as HTMLElement).innerText = "Submit Verification";
                        (div.querySelector("#cg-answer") as HTMLInputElement).value = "";

                        challengeText.innerText = `"${newChallenge.context}"`;
                        conditionHighlight.innerText = `${newChallenge.condition}`;

        btn_complete.onclick = async()=>{
        const res = await fetch(config.API_URL_VERIFY_CHALLENGE,{
        method:"POST",
        headers:{
            "Content-Type":"application/json",
            "x-api-key":"my-api",
            "Authorization":`Bearer ${newChallenge.token}`
        },
        body:JSON.stringify({
            answer: (div.querySelector("#cg-answer") as HTMLInputElement).value
        }),
       });

       const result  = await res.json();

       if(result.status === "success" && result.data.challenge_verified === true){
         console.log(result)
         div.remove();
         cookieManager.set("cg_human_verified",result.data.cookies.token,72);
        }else{
            window.location.href = "https://verify.cynoguard.com/h/verify?token="+token;
        }
      }
    }
  }   
 }
}
    }

   };

        const sync = async()=>{
        // const scriptTag = document.currentScript as HTMLScriptElement;
        // const apiKey = scriptTag?.getAttribute('data-api-key')
        // if (!apiKey) return;
         try {

            if(cookieManager.get("cg_human_verified")){
                const res = await fetch(config.API_URL_VERIFY_SESSION_TOKEN,{
                    method:"GET",
                    keepalive:true,
                    headers:{
                        "Content-Type":"application/json",
                        "Authorization":`Bearer ${cookieManager.get("cg_human_verified")}`,
                    }
                });

                const result = await res.json();
                if(result.status === "session-verified"){
                    // Session is valid, do nothing
                    return;
                }else{
                    const res = await fetch(config.API_URL_VERIFY_HUMAN,{
                        method:"POST",
                        keepalive:true,
                        headers:{
                            "Content-Type":"application/json",
                            "x-api-key":"my-api"
                        },
                        body:JSON.stringify(collectSignals()),
                    });

                    const result = await res.json();
                
                    if(result.status === "success" && result.data.action_status === "uncertain"){
                        showVerificationDialog(result.data.challenge,result.data.challenge.token);
                    } else {
                        showVerificationDialog(result.data.challenge,result.data.challenge.token);
                        cookieManager.set("cg_human_verified",result.data.cookies.token,72);
                    }
                }
            }else{
            
            const res = await fetch(config.API_URL_VERIFY_HUMAN,{
                method:"POST",
                keepalive:true,
                headers:{
                    "Content-Type":"application/json",
                    "x-api-key":"my-api"
                },
                body:JSON.stringify(collectSignals()),
            });

            const result = await res.json();
           
            if(result.status === "success" && result.data.action_status === "uncertain"){
                showVerificationDialog(result.data.challenge,result.data.challenge.token);
            } else {
                showVerificationDialog(result.data.challenge,result.data.challenge.token);
                cookieManager.set("cg_human_verified",result.data.cookies.token,72);
            }

          }

         } catch (error) {
            console.log(error)
            // Silently fail to avoid breaking customer site
         }
       }
       if(document.readyState === "loading"){
        document.addEventListener("DOMContentLoaded",sync);
       }
       else{
          sync();
       }


    }  
)();