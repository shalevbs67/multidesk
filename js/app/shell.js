/* אפליקציה · מעטפת: בניית רכיבים קבועים, ווידג'טים, בחירת נכס ומעבר בין סקטורים */
function buildStatic(){const opts=Object.keys(ASSET_PROFILES).map(k=>`<option value="${k}">${ASSET_PROFILES[k].name}</option>`).join('');$('pubAsset').innerHTML=opts;

 const cats={};Object.keys(ASSET_PROFILES).forEach(k=>{(cats[ASSET_PROFILES[k].catName]=cats[ASSET_PROFILES[k].catName]||[]).push(k)});
 $('assetSel').innerHTML=Object.keys(cats).map(c=>`<optgroup label="${c}">`+cats[c].map(k=>`<option value="${k}"${k===currentAsset?' selected':''}>${ASSET_PROFILES[k].emoji} ${ASSET_PROFILES[k].name}</option>`).join('')+'</optgroup>').join('');try{renderAssetPick('');}catch(e){}}
function tvWidget(boxId,script,cfg,h){const c=$(boxId);if(!c)return;c.innerHTML='';const w=document.createElement('div');w.className='tradingview-widget-container';w.style.height=h+'px';const i=document.createElement('div');i.className='tradingview-widget-container__widget';i.style.height='100%';w.appendChild(i);const s=document.createElement('script');s.src='https://s3.tradingview.com/external-embedding/embed-widget-'+script+'.js';s.async=true;s.text=JSON.stringify(Object.assign({width:'100%',height:h,colorTheme:'dark',isTransparent:true,locale:'he_IL'},cfg));w.appendChild(s);c.appendChild(w);}
function selectAsset(k){currentAsset=k;if($('assetSel'))$('assetSel').value=k;try{renderAssetPick('');}catch(e){}$('pubAsset').value=k;renderDnaStatic();renderAll();onShow(currentSector);refreshAsset(false);}
function switchSector(id,btn){document.querySelectorAll('.sector').forEach(e=>e.classList.remove('active'));document.querySelectorAll('.nav-btn').forEach(e=>e.classList.remove('active'));$('sector-'+id).classList.add('active');if(btn)btn.classList.add('active');if(currentSector==='analysis'&&id!=='analysis')mapStop();currentSector=id;document.body.classList.toggle('sec-home',id==='home');onShow(id);try{secChips();}catch(e){}}
function onShow(id){
 if(id==='signals'){try{ltRender();ltTick();}catch(e){}try{ddRefresh(false);}catch(e){}}
 if(id==='agents'){agLoad();}
 if(id==='home')renderHome();
 if(id==='exp')renderExperiments();
 if(id==='news'){loadNewsWidgets();renderSessBoard();mbPaint();}
 if(id==='analysis'){exp10Paint();setTimeout(loadTradingViewChart,80);tvWidget('tvTA','technical-analysis',{symbol:ASSET_PROFILES[currentAsset].tv,interval:'1h',showIntervalTabs:true},430);renderAnalysis();mapStart();setTimeout(()=>{renderZones();renderWhy();renderScen();renderLS();},350);}
 if(id==='signals'){renderSignalsUI();}
 if(id==='lab'){renderLab();}
 if(id==='routine'){renderGuideBox();renderSessClock();}
 if(id==='performance'){try{renderReport();}catch(e){}setTimeout(drawEquityCurve,80);loadPulse();loadDerivs();loadPerfWidgets();renderBrief();}
 if(id==='publish'&&pubTab==='live')loadFeeds(false);
 if(id==='arena')renderArena();
 if(id==='academy')renderAcademy();
 if(id==='achieve')renderAchieve();
}
function loadNewsWidgets(){if(!calLoaded){tvWidget('tvCal','events',{importanceFilter:'0,1',countryFilter:'us,eu,gb,jp,ch,il,cn'},520);calLoaded=true;}if(newsAsset!==currentAsset){tvWidget('tvNews','timeline',{feedMode:'symbol',symbol:ASSET_PROFILES[currentAsset].tv,displayMode:'regular'},520);newsAsset=currentAsset;}}
function loadPerfWidgets(){if(perfWL)return;perfWL=true;const T=(title,arr)=>({title,originalTitle:title,symbols:arr.map(([s,d])=>({s,d}))});
 tvWidget('tvOverview','market-overview',{showChart:true,tabs:[T('מדדים',[['FOREXCOM:SPXUSD','S&P 500'],['FOREXCOM:NSXUSD','נאסד״ק 100'],['FOREXCOM:DJI','דאו ג׳ונס']]),T('מתכות ואנרגיה',[['OANDA:XAUUSD','זהב'],['OANDA:XAGUSD','כסף'],['TVC:USOIL','נפט WTI']]),T('מט״ח',[['FX:EURUSD','EUR/USD'],['FX:GBPUSD','GBP/USD'],['FX:USDJPY','USD/JPY']]),T('קריפטו',[['BINANCE:BTCUSDT','ביטקוין'],['BINANCE:ETHUSDT','את׳ריום']])]},560);
 tvWidget('tvFx','forex-heat-map',{currencies:['EUR','USD','JPY','GBP','CHF','AUD','CAD','NZD']},420);
 tvWidget('tvCrypto','crypto-coins-heatmap',{dataSource:'Crypto',blockSize:'market_cap_calc',blockColor:'change',hasTopBar:false,isDataSetEnabled:false,isZoomEnabled:true,hasSymbolTooltip:true},420);
 tvWidget('tvStocks','stock-heatmap',{exchanges:[],dataSource:'SPX500',grouping:'sector',blockSize:'market_cap_basic',blockColor:'change',hasTopBar:false,isDataSetEnabled:false,isZoomEnabled:true,hasSymbolTooltip:true},420);}
