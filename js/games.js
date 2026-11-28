/**
 * games.js — Mini-games for Minecraft & Terminal themes
 *
 * Minecraft theme:
 *   1. Creeper Whack — whack-a-mole with creepers (30 s)
 *   2. Dig Deep      — mine blocks, find diamond
 *
 * Terminal theme:
 *   1. snake.sh      — Neon terminal Snake with $ packets, golden ★ bonuses, WASD/Arrows + D-pad/swipe
 *   2. firewall.sh   — Neon Breakout / Firewall Breaker with mouse/touch/keyboard paddle & combos
 */
(function () {
  var h = window._h || {};
  var beep = h.beep || function(){};
  var burst = h.burst || function(){};
  var ctr = h.ctr || function(el){var r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2];};
  var ach = h.ach || function(){};
  var BLOCKS = h.BLOCKS || {};
  var CREEPER_URL = h.CREEPER_URL || "";
  var RM = h.RM || false;
  var GC = h.GC || ["#5fa83a"];

  function $(id){ return document.getElementById(id); }

  /* ════════════════════════════════════════════════════════════
     GAME 1 (MC): CREEPER WHACK
  ═══════════════════════════════════════════════════════════ */
  var whackHoles = [], whackScore=0, whackTime=30, whackRun=false, whackBest=0, whackTickL, whackSpawnT;
  try { whackBest = +localStorage.getItem("hsk_wb")||0; } catch(e){}

  function initWhack(){
    var grid = $("wh-grid"); if(!grid) return;
    $("wh-best").textContent = whackBest;
    for(var i=0;i<9;i++){
      var h2=document.createElement("button");
      h2.className="wh-hole"; h2.type="button";
      h2.setAttribute("aria-label","Hole "+(i+1));
      if(BLOCKS.dirt && BLOCKS.dirt.u) {
        h2.style.backgroundImage = "url("+BLOCKS.dirt.u+")";
        h2.style.backgroundSize = "48px";
        h2.style.imageRendering = "pixelated";
      }
      h2.innerHTML='<img alt="" src="'+CREEPER_URL+'" style="width:70%;position:absolute;left:15%;bottom:0;transform:translateY(105%);transition:transform .1s;image-rendering:pixelated;">';
      h2.onclick=function(){
        if(!whackRun||!this.classList.contains("up"))return;
        this.classList.remove("up"); this.classList.add("hit");
        var c=ctr(this); var self=this;
        setTimeout(function(){self.classList.remove("hit");},120);
        whackScore++; $("wh-score").textContent=whackScore;
        burst(c[0],c[1],GC,10); beep(520+whackScore*8,.06);
      };
      grid.appendChild(h2); whackHoles.push(h2);
    }
  }

  function whackPop(){
    if(!whackRun)return;
    var h2=whackHoles[Math.random()*9|0];
    if(!h2.classList.contains("up")){
      h2.classList.add("up");
      var img=h2.querySelector("img");
      if(img) img.style.transform="translateY(8%)";
      setTimeout(function(){
        h2.classList.remove("up");
        if(img) img.style.transform="translateY(105%)";
      },Math.max(450,950-(30-whackTime)*16));
    }
    whackSpawnT=setTimeout(whackPop,Math.max(280,750-(30-whackTime)*14));
  }

  var whackBtn = $("wh-go");
  if(whackBtn){
    initWhack();
    whackBtn.onclick=function(){
      whackScore=0; whackTime=30; whackRun=true;
      $("wh-score").textContent=0; $("wh-time").textContent=30;
      $("wh-msg").textContent="Go!"; this.disabled=true;
      whackPop();
      whackTickL=setInterval(function(){
        whackTime--; $("wh-time").textContent=whackTime;
        if(whackTime<=0){
          clearInterval(whackTickL); clearTimeout(whackSpawnT);
          whackRun=false;
          whackHoles.forEach(function(h2){
            h2.classList.remove("up");
            var img=h2.querySelector("img");
            if(img) img.style.transform="translateY(105%)";
          });
          whackBtn.disabled=false; whackBtn.textContent="Play again";
          var nb=whackScore>whackBest;
          if(nb){whackBest=whackScore;$("wh-best").textContent=whackBest;
            try{localStorage.setItem("hsk_wb",whackBest);}catch(e){}}
          $("wh-msg").textContent="Time's up! You hit "+whackScore+(nb?" 🏆 NEW BEST!":"");
          if(whackScore>=15) ach("whack15","Creeper Slayer","15+ creepers in one round");
          if(whackScore>=25) ach("whack25","Legend","25+ creepers — insane!");
        }
      },1000);
    };
  }

  /* ════════════════════════════════════════════════════════════
     GAME 2 (MC): DIG DEEP
  ═══════════════════════════════════════════════════════════ */
  var digInv={}, digMined=0, digCur, digHits=0, digCracks=[];
  try{digInv=JSON.parse(localStorage.getItem("hsk_inv")||"{}");
      digMined=+localStorage.getItem("hsk_mined")||0;}catch(e){}
  var DIG_ORDER=["dirt","dirt","dirt","stone","stone","stone","stone","coal","coal","iron","iron","gold","diamond"];

  function renderInv(){
    var inv=$("dig-inv"); if(!inv)return;
    var keys=Object.keys(BLOCKS).filter(function(k){return k!=="grass";});
    inv.innerHTML=keys.map(function(k){
      return '<div class="dig-slot"><div class="dig-slot-icon" style="background-image:url('+BLOCKS[k].u+');width:36px;height:36px;border:2px solid #444;image-rendering:pixelated;"></div>'
        +'<span>'+(digInv[k]||0)+'</span></div>';
    }).join("");
    var dm=$("dig-mined"); if(dm) dm.textContent=digMined;
  }

  function nextBlock(){
    digCur=DIG_ORDER[Math.random()*DIG_ORDER.length|0];
    digHits=0; digCracks=[];
    for(var i=0;i<60;i++) digCracks.push([Math.random()*16|0,Math.random()*16|0]);
    var blk=$("dig-block"); if(!blk)return;
    blk.style.backgroundImage="url("+BLOCKS[digCur].u+")";
    blk.setAttribute("aria-label","Mine "+digCur);
    var crk=$("dig-crack");
    if(crk){var cx=crk.getContext("2d");cx.clearRect(0,0,16,16);}
    var msg=$("dig-msg"); if(msg) msg.textContent=digCur;
  }

  function drawCracks(){
    var crk=$("dig-crack"); if(!crk)return;
    var cx=crk.getContext("2d"); cx.clearRect(0,0,16,16);
    cx.fillStyle="rgba(0,0,0,.6)";
    var maxH=BLOCKS[digCur]?BLOCKS[digCur].c.length+2:4;
    var n=Math.ceil(digHits/maxH*digCracks.length);
    for(var i=0;i<n;i++) cx.fillRect(digCracks[i][0],digCracks[i][1],1,1);
  }

  var digBlock=$("dig-block");
  if(digBlock){
    renderInv(); nextBlock();
    digBlock.onclick=function(){
      digHits++;
      var c=ctr(this); beep(200+digHits*30,.05);
      if(!RM) this.animate([{transform:"scale(.93)"},{transform:"none"}],{duration:120});
      var maxH=BLOCKS[digCur]?BLOCKS[digCur].c.length+2:4;
      if(digHits>=maxH){
        burst(c[0],c[1],(BLOCKS[digCur]?BLOCKS[digCur].c:[]).concat(BLOCKS[digCur]&&BLOCKS[digCur].o?[BLOCKS[digCur].o]:[]),22);
        digInv[digCur]=(digInv[digCur]||0)+1; digMined++;
        try{localStorage.setItem("hsk_inv",JSON.stringify(digInv));
            localStorage.setItem("hsk_mined",digMined);}catch(e){}
        renderInv();
        if(digCur==="diamond") ach("diamond","Diamonds!","You found a diamond 💎");
        if((digInv.diamond||0)>=5) ach("d5","Rich","5 diamonds mined");
        if(digMined>=25) ach("miner","Iron Will","25 blocks mined");
        nextBlock();
      } else { drawCracks(); var msg=$("dig-msg"); if(msg) msg.textContent=digCur+" "+digHits+"/"+maxH; }
    };
  }

  /* ════════════════════════════════════════════════════════════
     GAME 3 (Terminal): SNAKE.SH
     360x220 canvas (18x11 grid of 20px cells)
  ═══════════════════════════════════════════════════════════ */
  var snCv = $("snake-canvas");
  if (snCv) {
    var snCtx = snCv.getContext("2d");
    var SN_CELL = 20, SN_COLS = 18, SN_ROWS = 11;
    var snBody = [], snDir = {x:1,y:0}, snNext = {x:1,y:0};
    var snFood = {x:12,y:5}, snBonus = null, snBonusTtl = 0;
    var snScore = 0, snBest = 0, snRun = false, snTimer = null, snSparks = [];
    try { snBest = +localStorage.getItem("hsk_snbest") || 0; } catch(e){}
    if ($("snake-best")) $("snake-best").textContent = snBest;

    function spawnFood(avoidBonus) {
      var free = [];
      for (var x = 0; x < SN_COLS; x++) {
        for (var y = 0; y < SN_ROWS; y++) {
          var hit = snBody.some(function(p){ return p.x === x && p.y === y; });
          if (!hit && (!avoidBonus || !snBonus || snBonus.x !== x || snBonus.y !== y)) {
            free.push({x:x, y:y});
          }
        }
      }
      return free.length ? free[Math.random() * free.length | 0] : {x:0, y:0};
    }

    function addSnSparks(gx, gy, col) {
      var cx = gx * SN_CELL + SN_CELL/2, cy = gy * SN_CELL + SN_CELL/2;
      for (var i = 0; i < 10; i++) {
        snSparks.push({
          x: cx, y: cy,
          vx: (Math.random() - 0.5) * 4,
          vy: (Math.random() - 0.5) * 4,
          life: 14, col: col
        });
      }
    }

    function drawSnakeFrame(msgOverlay) {
      snCtx.fillStyle = "#020b05";
      snCtx.fillRect(0, 0, snCv.width, snCv.height);

      // Subtle terminal grid
      snCtx.strokeStyle = "rgba(57,255,20,0.08)";
      snCtx.lineWidth = 1;
      for (var gx = 0; gx <= SN_COLS; gx++) {
        snCtx.beginPath(); snCtx.moveTo(gx*SN_CELL, 0); snCtx.lineTo(gx*SN_CELL, snCv.height); snCtx.stroke();
      }
      for (var gy = 0; gy <= SN_ROWS; gy++) {
        snCtx.beginPath(); snCtx.moveTo(0, gy*SN_CELL); snCtx.lineTo(snCv.width, gy*SN_CELL); snCtx.stroke();
      }

      // Regular food ($)
      snCtx.fillStyle = "#39ff14";
      snCtx.font = "bold 15px monospace";
      snCtx.textAlign = "center";
      snCtx.textBaseline = "middle";
      snCtx.shadowColor = "#39ff14";
      snCtx.shadowBlur = 8;
      snCtx.fillText("$", snFood.x * SN_CELL + SN_CELL/2, snFood.y * SN_CELL + SN_CELL/2 + 1);

      // Bonus star (★)
      if (snBonus) {
        snCtx.fillStyle = "#ffe14d";
        snCtx.shadowColor = "#ffe14d";
        snCtx.fillText("★", snBonus.x * SN_CELL + SN_CELL/2, snBonus.y * SN_CELL + SN_CELL/2 + 1);
      }
      snCtx.shadowBlur = 0;

      // Snake body
      snBody.forEach(function(seg, i) {
        var isHead = i === 0;
        snCtx.fillStyle = isHead ? "#7eff66" : (i % 2 === 0 ? "#39ff14" : "#24c90b");
        var pad = isHead ? 1 : 2;
        snCtx.fillRect(seg.x * SN_CELL + pad, seg.y * SN_CELL + pad, SN_CELL - pad*2, SN_CELL - pad*2);
        if (isHead) {
          snCtx.fillStyle = "#020b05";
          snCtx.fillRect(seg.x * SN_CELL + 5, seg.y * SN_CELL + 5, 3, 3);
          snCtx.fillRect(seg.x * SN_CELL + 12, seg.y * SN_CELL + 5, 3, 3);
        }
      });

      // Sparks
      snSparks = snSparks.filter(function(s) {
        s.x += s.vx; s.y += s.vy; s.life--;
        snCtx.fillStyle = s.col;
        snCtx.globalAlpha = Math.max(0, s.life / 14);
        snCtx.fillRect(s.x, s.y, 3, 3);
        snCtx.globalAlpha = 1;
        return s.life > 0;
      });

      if (msgOverlay) {
        snCtx.fillStyle = "rgba(2, 11, 5, 0.78)";
        snCtx.fillRect(0, 0, snCv.width, snCv.height);
        snCtx.fillStyle = "#39ff14";
        snCtx.font = "bold 15px monospace";
        snCtx.fillText(msgOverlay, snCv.width/2, snCv.height/2 - 8);
        snCtx.fillStyle = "#7fd69a";
        snCtx.font = "12px monospace";
        snCtx.fillText("Press ▶ Run snake.sh to play", snCv.width/2, snCv.height/2 + 16);
      }
    }

    function resetSnakeState() {
      snBody = [{x:5,y:5},{x:4,y:5},{x:3,y:5}];
      snDir = {x:1,y:0}; snNext = {x:1,y:0};
      snScore = 0; snBonus = null; snBonusTtl = 0; snSparks = [];
      snFood = spawnFood(false);
      if ($("snake-score")) $("snake-score").textContent = 0;
      if ($("snake-len")) $("snake-len").textContent = 3;
    }

    function setSnDir(name) {
      if (!snRun) return;
      if (name === "up"    && snDir.y !== 1)  snNext = {x:0, y:-1};
      if (name === "down"  && snDir.y !== -1) snNext = {x:0, y:1};
      if (name === "left"  && snDir.x !== 1)  snNext = {x:-1, y:0};
      if (name === "right" && snDir.x !== -1) snNext = {x:1, y:0};
    }

    function endSnake() {
      snRun = false;
      clearTimeout(snTimer);
      var nb = snScore > snBest;
      if (nb) {
        snBest = snScore;
        if ($("snake-best")) $("snake-best").textContent = snBest;
        try { localStorage.setItem("hsk_snbest", snBest); } catch(e){}
      }
      beep(140, 0.2, "sawtooth");
      if ($("snake-go")) { $("snake-go").disabled = false; $("snake-go").textContent = "↻ Play again"; }
      if ($("snake-msg")) $("snake-msg").textContent = "SEGFAULT! Score " + snScore + (nb ? " 🏆 NEW BEST!" : "");
      drawSnakeFrame("GAME OVER — SCORE: " + snScore);
    }

    function stepSnake() {
      if (!snRun) return;
      snDir = snNext;
      var head = { x: snBody[0].x + snDir.x, y: snBody[0].y + snDir.y };

      if (head.x < 0 || head.x >= SN_COLS || head.y < 0 || head.y >= SN_ROWS ||
          snBody.some(function(p){ return p.x === head.x && p.y === head.y; })) {
        endSnake();
        return;
      }

      snBody.unshift(head);

      var ate = (head.x === snFood.x && head.y === snFood.y);
      var ateBonus = (snBonus && head.x === snBonus.x && head.y === snBonus.y);

      if (ate) {
        snScore += 10;
        addSnSparks(head.x, head.y, "#39ff14");
        beep(580, 0.05, "square");
        snFood = spawnFood(true);
        if (!snBonus && Math.random() < 0.25) {
          snBonus = spawnFood(false);
          snBonusTtl = 45;
        }
      } else if (ateBonus) {
        snScore += 30;
        addSnSparks(head.x, head.y, "#ffe14d");
        beep(880, 0.08, "square");
        snBonus = null;
      } else {
        snBody.pop();
      }

      if (snBonus) {
        snBonusTtl--;
        if (snBonusTtl <= 0) snBonus = null;
      }

      if ($("snake-score")) $("snake-score").textContent = snScore;
      if ($("snake-len")) $("snake-len").textContent = snBody.length;
      if (snScore >= 100) ach("snake100", "Root Serpent", "Scored 100+ in snake.sh");

      drawSnakeFrame(null);
      var delay = Math.max(70, 145 - Math.floor(snScore / 25) * 6);
      snTimer = setTimeout(stepSnake, delay);
    }

    resetSnakeState();
    drawSnakeFrame("SNAKE.SH READY");

    var snBtn = $("snake-go");
    if (snBtn) {
      snBtn.onclick = function() {
        clearTimeout(snTimer);
        resetSnakeState();
        snRun = true;
        this.disabled = true;
        if ($("snake-msg")) $("snake-msg").textContent = "Running... collect $ packets!";
        stepSnake();
      };
    }

    document.querySelectorAll(".dpad-btn").forEach(function(btn) {
      btn.onclick = function() { setSnDir(this.dataset.dir); };
    });

    // Touch swipe on snake canvas
    var swX = 0, swY = 0;
    snCv.addEventListener("touchstart", function(e) {
      if (e.touches[0]) { swX = e.touches[0].clientX; swY = e.touches[0].clientY; }
    }, {passive: true});
    snCv.addEventListener("touchend", function(e) {
      if (!snRun || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - swX;
      var dy = e.changedTouches[0].clientY - swY;
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
      if (Math.abs(dx) > Math.abs(dy)) setSnDir(dx > 0 ? "right" : "left");
      else setSnDir(dy > 0 ? "down" : "up");
    }, {passive: true});

    document.addEventListener("keydown", function(e) {
      if (!snRun) return;
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      var map = {
        ArrowUp:"up", w:"up", W:"up",
        ArrowDown:"down", s:"down", S:"down",
        ArrowLeft:"left", a:"left", A:"left",
        ArrowRight:"right", d:"right", D:"right"
      };
      if (map[e.key]) {
        e.preventDefault();
        setSnDir(map[e.key]);
      }
    });
  }

  /* ════════════════════════════════════════════════════════════
     GAME 4 (Terminal): FIREWALL.SH (Neon Breakout)
     360x220 canvas
  ═══════════════════════════════════════════════════════════ */
  var fwCv = $("fw-canvas");
  if (fwCv) {
    var fwCtx = fwCv.getContext("2d");
    var FW_W = 360, FW_H = 220;
    var fwRun = false, fwRaf = null;
    var fwScore = 0, fwLives = 3, fwLvl = 1, fwCombo = 0, fwBest = 0;
    try { fwBest = +localStorage.getItem("hsk_fwbest") || 0; } catch(e){}
    if ($("fw-best")) $("fw-best").textContent = fwBest;

    var pad = { w: 72, h: 10, x: (FW_W - 72)/2, y: FW_H - 18, vx: 0 };
    var ball = { x: FW_W/2, y: FW_H - 30, vx: 2.5, vy: -2.7, r: 5 };
    var bricks = [], fwSparks = [];

    function buildBricks(lvl) {
      bricks = [];
      var rows = Math.min(5, 3 + lvl - 1), cols = 8;
      var bw = 38, bh = 13, gap = 4, offX = 14, offY = 20;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var hp = (r === 0 && lvl >= 1) ? 2 : 1;
          bricks.push({
            x: offX + c * (bw + gap),
            y: offY + r * (bh + gap),
            w: bw, h: bh, hp: hp,
            col: hp === 2 ? "#ffe14d" : (r % 2 === 0 ? "#39ff14" : "#33ebcb")
          });
        }
      }
    }

    function resetBall() {
      ball.x = pad.x + pad.w/2;
      ball.y = pad.y - 8;
      var sp = 2.4 + (fwLvl - 1) * 0.25;
      ball.vx = (Math.random() > 0.5 ? 1 : -1) * sp;
      ball.vy = -sp * 1.05;
      fwCombo = 0;
    }

    function addFwSparks(x, y, col) {
      for (var i = 0; i < 8; i++) {
        fwSparks.push({
          x: x, y: y,
          vx: (Math.random() - 0.5) * 4.5,
          vy: (Math.random() - 0.5) * 4.5,
          life: 16, col: col
        });
      }
    }

    function drawFwFrame(overlayTitle) {
      fwCtx.fillStyle = "#020b05";
      fwCtx.fillRect(0, 0, FW_W, FW_H);

      // Scanline grid
      fwCtx.strokeStyle = "rgba(57,255,20,0.06)";
      for (var y = 0; y < FW_H; y += 14) {
        fwCtx.beginPath(); fwCtx.moveTo(0, y); fwCtx.lineTo(FW_W, y); fwCtx.stroke();
      }

      // Bricks
      bricks.forEach(function(b) {
        if (b.hp <= 0) return;
        fwCtx.fillStyle = b.hp === 2 ? "#ffe14d" : b.col;
        fwCtx.fillRect(b.x, b.y, b.w, b.h);
        fwCtx.strokeStyle = "#020b05";
        fwCtx.strokeRect(b.x, b.y, b.w, b.h);
      });

      // Paddle
      fwCtx.fillStyle = "#39ff14";
      fwCtx.shadowColor = "#39ff14";
      fwCtx.shadowBlur = 10;
      fwCtx.fillRect(pad.x, pad.y, pad.w, pad.h);
      fwCtx.shadowBlur = 0;

      // Ball
      fwCtx.fillStyle = "#fff";
      fwCtx.beginPath();
      fwCtx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      fwCtx.fill();

      // Sparks
      fwSparks = fwSparks.filter(function(s) {
        s.x += s.vx; s.y += s.vy; s.life--;
        fwCtx.fillStyle = s.col;
        fwCtx.globalAlpha = Math.max(0, s.life / 16);
        fwCtx.fillRect(s.x, s.y, 3, 3);
        fwCtx.globalAlpha = 1;
        return s.life > 0;
      });

      if (overlayTitle) {
        fwCtx.fillStyle = "rgba(2, 11, 5, 0.78)";
        fwCtx.fillRect(0, 0, FW_W, FW_H);
        fwCtx.fillStyle = "#39ff14";
        fwCtx.font = "bold 15px monospace";
        fwCtx.textAlign = "center";
        fwCtx.fillText(overlayTitle, FW_W/2, FW_H/2 - 8);
        fwCtx.fillStyle = "#7fd69a";
        fwCtx.font = "12px monospace";
        fwCtx.fillText("Click ▶ Breach Firewall to launch", FW_W/2, FW_H/2 + 16);
      }
    }

    function endFw(msg) {
      fwRun = false;
      cancelAnimationFrame(fwRaf);
      var nb = fwScore > fwBest;
      if (nb) {
        fwBest = fwScore;
        if ($("fw-best")) $("fw-best").textContent = fwBest;
        try { localStorage.setItem("hsk_fwbest", fwBest); } catch(e){}
      }
      if ($("fw-go")) { $("fw-go").disabled = false; $("fw-go").textContent = "↻ Breach Again"; }
      if ($("fw-msg")) $("fw-msg").textContent = msg + " Score: " + fwScore + (nb ? " 🏆 NEW BEST!" : "");
      drawFwFrame("FIREWALL REPORT — SCORE: " + fwScore);
    }

    function tickFw() {
      if (!fwRun) return;
      pad.x = Math.max(0, Math.min(FW_W - pad.w, pad.x + pad.vx));

      ball.x += ball.vx;
      ball.y += ball.vy;

      // Wall bounce
      if (ball.x - ball.r < 0) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); beep(420, 0.02); }
      if (ball.x + ball.r > FW_W) { ball.x = FW_W - ball.r; ball.vx = -Math.abs(ball.vx); beep(420, 0.02); }
      if (ball.y - ball.r < 0) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); beep(420, 0.02); }

      // Paddle bounce
      if (ball.vy > 0 &&
          ball.y + ball.r >= pad.y &&
          ball.y - ball.r <= pad.y + pad.h &&
          ball.x >= pad.x - 4 && ball.x <= pad.x + pad.w + 4) {
        var hitRatio = ((ball.x - (pad.x + pad.w/2)) / (pad.w/2));
        var speed = Math.min(4.6, Math.hypot(ball.vx, ball.vy) * 1.015);
        ball.vx = hitRatio * speed * 0.9;
        ball.vy = -Math.sqrt(Math.max(2.5, speed * speed - ball.vx * ball.vx));
        ball.y = pad.y - ball.r;
        fwCombo = 0;
        beep(540, 0.03, "triangle");
      }

      // Brick collisions
      var alive = 0;
      for (var i = 0; i < bricks.length; i++) {
        var b = bricks[i];
        if (b.hp <= 0) continue;
        alive++;
        if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w &&
            ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
          b.hp--;
          ball.vy = -ball.vy;
          fwCombo++;
          fwScore += 10 + Math.min(40, (fwCombo - 1) * 5);
          if ($("fw-score")) $("fw-score").textContent = fwScore;
          addFwSparks(b.x + b.w/2, b.y + b.h/2, b.col);
          beep(640 + Math.min(400, fwCombo * 30), 0.04, "square");
          if (b.hp <= 0) alive--;
          break;
        }
      }

      if (alive === 0) {
        fwLvl++;
        if ($("fw-lvl")) $("fw-lvl").textContent = fwLvl;
        ach("fwclr", "Firewall Cleared", "Reached Level " + fwLvl + " in firewall.sh!");
        buildBricks(fwLvl);
        resetBall();
      }

      // Bottom miss
      if (ball.y - ball.r > FW_H) {
        fwLives--;
        if ($("fw-lives")) $("fw-lives").textContent = Math.max(0, fwLives);
        beep(150, 0.16, "sawtooth");
        if (fwLives <= 0) {
          endFw("CONNECTION LOST.");
          return;
        }
        resetBall();
      }

      if (fwScore >= 300) ach("fw300", "Netrunner", "300+ points in firewall.sh");
      drawFwFrame(null);
      fwRaf = requestAnimationFrame(tickFw);
    }

    buildBricks(1);
    resetBall();
    drawFwFrame("FIREWALL.SH READY");

    function movePaddleClient(clientX) {
      var rect = fwCv.getBoundingClientRect();
      if (!rect.width) return;
      var x = (clientX - rect.left) * (FW_W / rect.width);
      pad.x = Math.max(0, Math.min(FW_W - pad.w, x - pad.w/2));
    }

    fwCv.addEventListener("pointermove", function(e) {
      if (fwRun) movePaddleClient(e.clientX);
    });
    fwCv.addEventListener("touchmove", function(e) {
      if (fwRun && e.touches[0]) {
        e.preventDefault();
        movePaddleClient(e.touches[0].clientX);
      }
    }, {passive: false});

    document.addEventListener("keydown", function(e) {
      if (!fwRun) return;
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") pad.vx = -5.5;
      if (e.key === "d" || e.key === "D" || e.key === "ArrowRight") pad.vx = 5.5;
    });
    document.addEventListener("keyup", function(e) {
      if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft" ||
          e.key === "d" || e.key === "D" || e.key === "ArrowRight") pad.vx = 0;
    });

    var fwBtn = $("fw-go");
    if (fwBtn) {
      fwBtn.onclick = function() {
        cancelAnimationFrame(fwRaf);
        fwScore = 0; fwLives = 3; fwLvl = 1; fwCombo = 0; fwSparks = [];
        pad.x = (FW_W - pad.w)/2; pad.vx = 0;
        buildBricks(1); resetBall();
        if ($("fw-score")) $("fw-score").textContent = 0;
        if ($("fw-lives")) $("fw-lives").textContent = 3;
        if ($("fw-lvl")) $("fw-lvl").textContent = 1;
        if ($("fw-msg")) $("fw-msg").textContent = "Breach active! Break all nodes.";
        fwRun = true;
        this.disabled = true;
        tickFw();
      };
    }
  }

})();
