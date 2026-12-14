// Durations and delays are milliseconds. Camera travel is configured in tour-config.js.
export const motion = {
  // Vector preset used by the Welcome and Projects titles.
  techText:{
    introMs:1000, speed:.9, fontSize:150, fontWeight:600, letterSpacing:-.05,
    dashLength:4, dashGap:2, strokeWidth:1, hoverStrokeWidth:2.5, frameWidth:2, specks:15,
    idle:true, idleLetterMs:420, idlePauseMs:900,
    selection:true, labels:true, guides:true, sweep:true
  },
  // CSS custom properties shared by the terminal, panel reveal and greeting.
  theme:{
    'welcome-animation':'1s','boot-background':'#050b10','boot-command':'#a7f4fc',
    'boot-prompt':'#63afbc','boot-status':'#b7cbd0','boot-seam':'#10212a'
  },
  command:'city.open("legacy")', typingMs:58, loadingMs:850, logIntervalMs:210, logFadeMs:140,
  bootLog:[
    ['boot','Starting Legacy City shell…'],
    ['disk','Mounting portfolio archive'],
    ['grid','Indexing city districts'],
    ['path','Plotting flythrough route'],
    ['lens','Calibrating street camera'],
    ['feed','Opening live city feed…']
  ],
  glitch:{glyphs:'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ/<>+=',colors:['#214653','#427583','#71c4c4'],fontSize:19,fontFamily:'monospace',spacing:.6,density:.8,baseOpacity:.19,baseColor:'#93c4cb',
    glitchAmount:.45,speed:.55,smooth:true,interactive:true,cursorRadius:115,clickEffect:'tear',
    flow:.35,edgeFade:.12,centerFade:.35,intro:true,dpr:1},
  panels:{columns:12,rows:4,first:17,second:33,blinkOpacity:.9,
    firstMs:160,blinkAt:340,blinkMs:160,relightAt:600,relightMs:220,
    secondAt:850,secondMs:280,waveAt:1120,fadeMs:360,waveMs:1500},
  districtTitle:{
    duration:760, letterDelay:34, ease:'outCubic', sweepMs:880,
    districts:{
      'About Me':{color:'#9deeff',y:['.9em',0],rotateX:[-55,0]},
      'Games in Progress':{color:'#ff9ed6',clipPath:['inset(0% 100% 0% 0%)','inset(0% 0% 0% 0%)'],ease:'steps(4)'},
      Writing:{color:'#ffe5a4',x:['-.55em',0],skewX:[24,0]},
      Records:{color:'#a9e5a1',clipPath:['inset(49% 0 49% 0)','inset(0% 0 0% 0)']},
      Contact:{color:'#bbadff',y:['-.66em',0],rotateY:[68,0]}
    }
  },
  departMs:380,departY:-5,
  reader:{openingOpacity:.3,openingScale:.3,openMs:550,closeMs:360,openEase:'outCubic',closeEase:'inQuad',textDelayMs:0,textMs:720,staggerMs:95,textY:8,
    perspective:900,tiltDegrees:10,tiltMs:160},
  carousel:{
    radiusScale:2.5,
    exitMs:320, settleDelayMs:230,
    revealMs:640,revealStaggerMs:90,revealY:18,spotlightRadius:9,spotlightStrength:.38,
    turnEase:'outCubic',turnMs:780,cardWidth:260,aspect:1.12,widthFraction:.48,heightFraction:.73,
    perspective:1800,tilt:-9,gap:17,curve:1,tiles:8,overlap:2,depthFade:.62,cornerRadius:12,
    swipePixels:6,momentumMs:160,flickWindowMs:85,wheelPixels:48,wheelDelayMs:270
  }
};
