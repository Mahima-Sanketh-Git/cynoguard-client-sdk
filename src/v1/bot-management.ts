import type { BotSignals } from "../types/bot-management";

(
    ()=>{

        const scriptTag = document.currentScript as HTMLScriptElement;
        const apiKey = scriptTag?.getAttribute('data-api-key')
        if (!apiKey) return;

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

        const getOrCreateSessionId = (): string => {
            let sid = cookieManager.get("cg_sid");
            if (!sid) {
                // Simple UUID v4 without lib dependency
                sid = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
                const r = (Math.random() * 16) | 0;
                return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
                });
                // Long-lived — 30 days, independent of auth JWT
                cookieManager.set("cg_sid", sid, 720);
            }
            return sid;
            };
        const config ={
            apiKey: scriptTag.dataset.apiKey,
            API_URL_VERIFY_HUMAN : "https://api.cynoguard.com/api/v1/bot-detection/verify",
            API_URL_VERIFY_CHALLENGE : "https://api.cynoguard.com/api/v1/verify-challenge",
            CHALLANGE_URL : "https://verify.cynoguard.com/h/verify",
            API_URL_VERIFY_SESSION_TOKEN:"https://api.cynoguard.com/api/v1/verify-session",
            API_URL_RETAKE_CHALLENGE:"https://api.cynoguard.com/api/v1/retake-challenge"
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
                sessionId:getOrCreateSessionId(),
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

const showVerificationDialog = (challenge: any, token: string) => {

  const div = document.createElement("div");
  div.id = "cynoguard-root";

  div.innerHTML = `
  <div class="cg-overlay">
      <div class="cg-box">
          <div class="cg-logo">
              <div class="cg-shield-icon" id="cg-shield-icon">
                   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0070f3" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              </div>
          </div>
          <h2 class="cg-title" id="cg-title">Verify Your Session</h2>
          <p class="cg-desc" id="cg-desc">We're confirming this request to protect your session from automated abuse.</p>
          
          <div class="cg-status-row" id="cg-status-row">
              <span class="cg-pulse"></span>
              <span class="cg-status-text">System awaiting validation</span>
          </div>

          <!-- SUCCESS STATE -->
          <div class="cg-success" id="cg-success">
              <div class="cg-success-icon">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                  </svg>
              </div>
              <p class="cg-success-title">Identity Verified</p>
              <p class="cg-success-sub">Your session has been authenticated successfully.</p>
              <div class="cg-success-badge">
                  <span class="cg-success-dot"></span>
                  <span>SESSION ACTIVE</span>
              </div>
          </div>

          <div class="cg-challenge" id="cg-challenge-block">
              <div class="cg-challenge-container">
                  <div class="cg-challenge-label">VERIFICATION CONTEXT</div>
                  <div class="cg-challenge-text"></div>
              </div>
              <p class="cg-instruction-sub">Identify and enter the <span id="cg-condition-highlight"></span> word above.</p>
          </div>

          <div class="cg-challenge-input" id="cg-challenge-input">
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
              <span>SOC2 • GDPR Ready</span>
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
      transition: all 0.3s ease;
  }

  .cg-shield-icon {
      width: 48px; height: 48px; background: rgba(0, 112, 243, 0.1);
      border-radius: 10px; display: flex; align-items: center; justify-content: center;
      margin: 0 auto 16px; transition: all 0.4s ease;
  }
  .cg-shield-icon.success {
      background: rgba(34, 197, 94, 0.1);
  }
  .cg-shield-icon.success svg { stroke: #22c55e; }

  .cg-title { font-size: 20px; font-weight: 600; margin: 0 0 8px; letter-spacing: -0.02em; transition: all 0.3s; }
  .cg-desc  { font-size: 12px; color: #a1a1aa; line-height: 1.5; margin-bottom: 24px; transition: all 0.3s; }

  .cg-status-row {
      display: inline-flex; align-items: center; gap: 8px;
      background: #18181b; padding: 6px 12px; border-radius: 6px; margin-bottom: 24px;
      border: 1px solid #27272a;
  }
  .cg-status-text { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #0070f3; letter-spacing: 0.05em; }

  /* ── SUCCESS STATE ── */
  .cg-success { display: none; margin-bottom: 24px; animation: cg-fade-in 0.5s ease forwards; }

  .cg-success-icon {
      width: 64px; height: 64px; background: rgba(34, 197, 94, 0.1);
      border: 1px solid rgba(34, 197, 94, 0.25);
      border-radius: 50%; display: flex; align-items: center; justify-content: center;
      margin: 0 auto 16px;
      animation: cg-pop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  }

  .cg-success-title {
      font-size: 18px; font-weight: 600; color: #fafafa;
      margin: 0 0 6px; letter-spacing: -0.02em;
  }

  .cg-success-sub {
      font-size: 12px; color: #71717a; margin: 0 0 16px; line-height: 1.5;
  }

  .cg-success-badge {
      display: inline-flex; align-items: center; gap: 6px;
      background: rgba(34, 197, 94, 0.08); border: 1px solid rgba(34, 197, 94, 0.2);
      padding: 5px 12px; border-radius: 100px;
      font-size: 10px; font-weight: 700; color: #22c55e;
      letter-spacing: 0.08em; text-transform: uppercase;
  }

  .cg-success-dot {
      width: 5px; height: 5px; background: #22c55e;
      border-radius: 50%; animation: cg-pulse-green 2s infinite;
  }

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
      box-sizing: border-box;
  }
  .cg-challenge-input input:focus { border-color: #0070f3; outline: none; box-shadow: 0 0 0 2px rgba(0, 112, 243, 0.2); }

  .cg-challenge-status { display: none; color: #ef4444; font-size: 12px; margin-top: 8px; margin-bottom: 4px; }

  #cg-btn, #cg-btn-complete {
      width: 100%; background: #fff; color: #000; border: none; height: 40px;
      border-radius: 6px; font-weight: 600; font-size: 14px; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px; transition: opacity 0.2s;
  }
  #cg-btn:hover, #cg-btn-complete:hover { background: #e4e4e7; }
  #cg-btn-complete { display: none; }

  .cg-footer { margin-top: 24px; font-size: 11px; color: #52525b; }
  .cg-footer-features { margin-top: 6px; font-size: 11px; color: #52525b; }
  .cg-brand { color: #71717a; font-weight: 600; }

  @keyframes cg-pulse-anim {
      0%   { box-shadow: 0 0 0 0 rgba(0, 112, 243, 0.4); }
      70%  { box-shadow: 0 0 0 8px rgba(0, 112, 243, 0); }
      100% { box-shadow: 0 0 0 0 rgba(0, 112, 243, 0); }
  }
  @keyframes cg-pulse-green {
      0%   { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.4); }
      70%  { box-shadow: 0 0 0 6px rgba(34, 197, 94, 0); }
      100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
  }
  @keyframes cg-pop {
      0%   { transform: scale(0.6); opacity: 0; }
      100% { transform: scale(1);   opacity: 1; }
  }
  @keyframes cg-fade-in {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0);   }
  }

  .cg-pulse { width: 6px; height: 6px; background: #0070f3; border-radius: 50%; animation: cg-pulse-anim 2s infinite; }
  `;

  const challengeText      = div.querySelector(".cg-challenge-text")    as HTMLElement;
  const conditionHighlight = div.querySelector("#cg-condition-highlight") as HTMLElement;

  if (challenge && challengeText && conditionHighlight) {
    challengeText.innerText      = `"${challenge.context}"`;
    conditionHighlight.innerText = `${challenge.condition}th`;
  }

  document.body.append(div, style);

  // ── Shared success transition ──────────────────────────
  const showSuccess = (cookieToken: string, persistenceHours = 72) => {
    // Set cookie
    cookieManager.set("cg_human_verified", cookieToken, persistenceHours);

    // Swap shield colour
    const icon = div.querySelector("#cg-shield-icon") as HTMLElement;
    icon.classList.add("success");
    icon.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;

    // Update header text
    (div.querySelector("#cg-title") as HTMLElement).innerText = "Verification Complete";
    (div.querySelector("#cg-desc")  as HTMLElement).innerText = "You've been identified as a human. Your session is now active.";

    // Hide all challenge UI
    (div.querySelector("#cg-status-row")     as HTMLElement).style.display = "none";
    (div.querySelector("#cg-challenge-block") as HTMLElement).style.display = "none";
    (div.querySelector("#cg-challenge-input") as HTMLElement).style.display = "none";
    (div.querySelector("#cg-btn")            as HTMLElement).style.display = "none";
    (div.querySelector("#cg-btn-complete")   as HTMLElement).style.display = "none";
    (div.querySelector(".cg-challenge-status") as HTMLElement).style.display = "none";

    // Show success panel
    (div.querySelector("#cg-success") as HTMLElement).style.display = "block";

    // Auto-dismiss after 2.2s
    setTimeout(() => {
      div.style.transition = "opacity 0.4s ease";
      div.style.opacity    = "0";
      setTimeout(() => div.remove(), 400);
    }, 2200);
  };

  // ── Verify Identity button ─────────────────────────────
  const btn = div.querySelector("#cg-btn") as HTMLButtonElement;
  btn.onclick = () => {
    (div.querySelector("#cg-challenge-block") as HTMLElement).style.display = "block";
    (div.querySelector("#cg-challenge-input") as HTMLElement).style.display = "block";
    (div.querySelector("#cg-status-row")      as HTMLElement).style.display = "none";
    (div.querySelector("#cg-btn-complete")    as HTMLElement).style.display = "flex";
    btn.style.display = "none";
  };

  // ── Submit Verification button ─────────────────────────
  const btn_complete = div.querySelector("#cg-btn-complete") as HTMLButtonElement;

  const submitAnswer = async (authToken: string) => {
    const answer = (div.querySelector("#cg-answer") as HTMLInputElement).value;

    const res = await fetch(config.API_URL_VERIFY_CHALLENGE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key":    apiKey,
        "Authorization": `Bearer ${authToken}`,
      },
      body: JSON.stringify({ answer }),
    });

    return await res.json();
  };

  const showFailure = () => {
    (div.querySelector("#cg-challenge-block") as HTMLElement).style.display = "none";
    (div.querySelector("#cg-challenge-input") as HTMLElement).style.display = "none";
    (div.querySelector(".cg-challenge-status") as HTMLElement).style.display = "block";
    (div.querySelector("#cg-btn-complete") as HTMLElement).innerText = "Retake Challenge";
  };

  const loadRetakeChallenge = async (retakeToken: string) => {
    const res = await fetch(config.API_URL_RETAKE_CHALLENGE, {
      method: "GET",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        "x-api-key":    apiKey,
        "Authorization": `Bearer ${retakeToken}`,
      },
    });
    return await res.json();
  };

  // First attempt
  btn_complete.onclick = async () => {
    const result = await submitAnswer(token);

    if (result.status === "success" && result.data.challenge_verified === true) {
      showSuccess(result.data.cookies.token);
      return;
    }

    showFailure();

    // Retake attempt
    btn_complete.onclick = async () => {
      const retakeData = await loadRetakeChallenge(result.data.challenge.retake_token);

      if (retakeData.status === "success") {
        const newChallenge = retakeData.data.challenge;

        challengeText.innerText      = `"${newChallenge.context}"`;
        conditionHighlight.innerText = `${newChallenge.condition}`;

        (div.querySelector("#cg-challenge-block") as HTMLElement).style.display = "block";
        (div.querySelector("#cg-challenge-input") as HTMLElement).style.display = "block";
        (div.querySelector(".cg-challenge-status") as HTMLElement).style.display = "none";
        (div.querySelector("#cg-btn-complete") as HTMLElement).innerText = "Submit Verification";
        (div.querySelector("#cg-answer") as HTMLInputElement).value = "";

        // Second (final) attempt
        btn_complete.onclick = async () => {
          const finalResult = await submitAnswer(newChallenge.token);

          if (finalResult.status === "success" && finalResult.data.challenge_verified === true) {
            showSuccess(finalResult.data.cookies.token);
          } else {
            window.location.href = "https://verify.cynoguard.com/h/verify?token=" + token;
          }
        };
      }
    };
  };
};

        const sync = async()=>{
         try {

            if(cookieManager.get("cg_human_verified")){
                const res = await fetch(config.API_URL_VERIFY_SESSION_TOKEN,{
                    method:"GET",
                    keepalive:true,
                    headers:{
                        "Content-Type":"application/json",
                        "x-api-key":apiKey,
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
                
                    if(result.status === "success" && result.data.assessment.action === "allow"){
                        // Low risk — set cookie silently, no dialog
                        cookieManager.set("cg_human_verified", result.data.cookies.token, 72);
                        // showVerificationDialog(result.data.challenge,result.data.challenge.token);
                    } else {
                        showVerificationDialog(result.data.challenge,result.data.challenge.token);
                        // cookieManager.set("cg_human_verified",result.data.cookies.token,72);
                    }
                }
            }else{
            
            const res = await fetch(config.API_URL_VERIFY_HUMAN,{
                method:"POST",
                keepalive:true,
                headers:{
                    "Content-Type":"application/json",
                    "x-api-key":apiKey,
                },
                body:JSON.stringify(collectSignals()),
            });

            const result = await res.json();
           
            if(result.status === "success" && result.data.assessment.action === "allow"){
                 // Low risk — set cookie silently, no dialog
                 cookieManager.set("cg_human_verified", result.data.cookies.token, 72);
                 // showVerificationDialog(result.data.challenge,result.data.challenge.token);
            } else {
                 showVerificationDialog(result.data.challenge,result.data.challenge.token);
                 // cookieManager.set("cg_human_verified",result.data.cookies.token,72);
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