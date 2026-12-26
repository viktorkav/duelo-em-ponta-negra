import * as T from 'three'

// Traços desenhados sobre a vista frontal da malha em repouso. O eixo
// horizontal cruza o nariz em 500, com 5 mil unidades por metro da malha.
export function expressao(rei){
 const tela=document.createElement('canvas')
 tela.width=tela.height=512
 const g=tela.getContext('2d')
 g.translate(-244,rei?-194:0)
 const pintar=(cor,d)=>{g.fillStyle=cor;g.fill(new Path2D(d))}
 for(let lado of [1,-1]){
  g.save()
  if(lado<0){g.translate(1000,0);g.scale(-1,1)}
  // A pálpebra cobre a íris. A pele se funde à sombra da sobrancelha.
  g.save()
  if(rei){g.translate(404,350);g.rotate(.16);g.scale(72,33)}
  else{g.translate(391,149);g.rotate(.112);g.scale(78,33)}
  const tom=g.createRadialGradient(0,0,.12,0,0,1)
  tom.addColorStop(0,rei?'#d39467':'#a45d38')
  tom.addColorStop(.67,rei?'#c1815a':'#975534')
  tom.addColorStop(1,rei?'#aa705700':'#70341e00')
  g.fillStyle=tom;g.fillRect(-1,-1,2,2);g.restore()
  if(rei){
   pintar('#efb67d','M355 346 Q392 343 454 361 Q406 375 355 346')
   pintar('#301c25','M328 347 Q386 329 427 350 L470 364 Q427 355 391 353 L356 346 L375 342Z')
   pintar('#773d32','M356 349 Q376 372 421 375 Q371 377 356 349 M354 349 L325 354 L361 345')
   pintar('#efa878','M345 361 Q379 372 424 370 Q384 382 345 361')
   pintar('#66342e','M391 371 Q419 372 440 362 Q420 378 391 371 M457 308 Q483 331 481 348 L456 354 Q480 343 457 308')
   pintar('#e5c4bc','M411 324 L476 343 L475 357 Q454 355 411 324')
   pintar('#432335','M412 329 Q451 349 477 344 L470 356 Q450 354 412 329 M486 337 L495 353 L485 349Z')
  }else{
   pintar('#b66a40','M338 145 Q386 132 438 155 Q392 175 338 145')
   pintar('#562719','M340 140 Q366 118 412 140 Q373 128 340 140')
   pintar('#231418','M309 156 L350 137 Q385 126 451 160 Q385 143 352 150 L333 146 Z')
   pintar('#54281f','M330 151 Q371 185 425 159 Q367 193 330 151 M341 155 L309 169 L341 160 M348 161 L330 178 L353 162')
   pintar('#be7043','M337 171 Q368 163 404 174 L371 177 L354 174 L321 189Z')
   pintar('#6f3726','M321 192 Q344 167 363 171 Q346 162 321 192 M383 178 Q410 179 436 162 Q411 185 383 178 M310 145 L339 141 L320 138Z')
   // A ponta da sobrancelha comprime a pálpebra na ponte do nariz.
   pintar('#713625','M416 117 Q464 142 478 115 L487 145 Q460 152 416 117 M457 65 Q491 81 489 112 L481 117 Q486 94 457 65')
   pintar('#271419','M386 104 L452 121 Q469 124 476 113 L475 127 L461 137 Q445 136 386 104 M479 87 Q494 103 480 120 L484 102Z')
   pintar('#ce7944','M469 75 L477 75 L493 101 L490 115 Q489 92 469 75')
   pintar('#783222','M399 373 Q400 348 421 331 L410 348Z')
   pintar('#53251b','M402 373 L414 351 L432 338 L420 362Z')
  }
  g.restore()
 }
 if(rei){
  pintar('#210f1a','M451 549 Q466 510 495 506 Q530 504 549 549 Q523 540 506 553 L489 552 Q471 544 451 549')
  pintar('#873135','M473 545 Q485 538 497 541 Q507 536 525 546 Q504 556 473 545')
  pintar('#ffe5bf','M464 532 Q496 493 536 532 Q505 523 464 532')
 }else{
  // O lábio sobe no centro e as comissuras caem, uma mais baixa que a outra.
  pintar('#843823','M410 369 Q425 348 445 310 Q463 284 490 286 L515 284 Q556 290 577 349 L590 373 Q565 357 534 370 Q499 383 460 367 Q429 358 410 369')
  pintar('#240f15','M414 364 C441 338 436 285 503 293 Q549 285 571 346 L585 368 Q562 358 538 364 Q502 379 462 364 Q436 355 414 364')
  pintar('#4f1721','M437 352 Q458 307 555 342 L568 357 Q544 353 516 367 L486 366 Q456 355 437 352')
  pintar('#94373a','M454 358 Q470 344 498 349 Q521 340 548 359 Q503 376 454 358')
  pintar('#d49577','M439 334 Q451 291 501 298 Q555 290 566 338 Q538 313 498 318 Q458 315 439 334')
  pintar('#ffefd4','M453 313 Q465 296 500 299 Q539 294 551 314 L545 322 Q513 314 503 319 L496 317 Q474 317 457 322Z')
 }
 const mapa=new T.CanvasTexture(tela)
 mapa.flipY=false;mapa.premultiplyAlpha=true
 return {mapa:{value:mapa},dor:{value:0}}
}

export function atingido(p){
 // A pausa segura o primeiro desenho. A varrida também lança, embora
 // a reação seja baixa. O relógio do voo vale para ambos os lutadores.
 switch(p.estado){
  case 'nocaute':
  case 'quique':
  case 'caido':return 1
  case 'levantar':return 1-T.MathUtils.smoothstep(p.t,0,p.dur-2)
  case 'dano':
  case 'quebra':return p.voo>0?1:1-T.MathUtils.smoothstep(p.t,2,5)
  default:return 0
 }
}
