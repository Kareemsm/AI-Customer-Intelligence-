

let RAW_DATA = [];
let filtered = [];
function autoCategory(review) {

    const text = Array.isArray(review)

        ? review.join(" ").toLowerCase()

        : String(review).toLowerCase();

    if (text.includes("battery"))
        return "Battery";

    if (
        text.includes("camera") ||
        text.includes("photo")
    )
        return "Camera";

    if (
        text.includes("screen") ||
        text.includes("display")
    )
        return "Display";

    if (
        text.includes("performance") ||
        text.includes("speed")
    )
        return "Performance";

    if (
        text.includes("software") ||
        text.includes("update")
    )
        return "Software";

    return "General";
}
async function loadData() {

    const response = await fetch(
        "/static/ai_sentiment.json"
    );

    const raw = await response.json();

    RAW_DATA = raw.map(item => ({

        review: Array.isArray(item.review)

            ? item.review.join(" ")

            : (
                item.review ||
                item.text ||
                "No review"
            ),

        sentiment:
            (
                item.sentiment ||
                item.label ||
                "NEUTRAL"
            ).toUpperCase(),

        score:
            item.score ||
            (Math.random() * 0.4 + 0.6),

        category:
            item.category ||
            autoCategory(item.review),

        phone:
            item.phone ||
            "Unknown"
    }));

    filtered = [...RAW_DATA];

    init();
}

window.onload = loadData;
async function uploadJSON(event) {

    const file = event.target.files[0];

    if (!file) return;

    const formData = new FormData();

    formData.append("file", file);

    const response = await fetch(
        "/upload-json",
        {
            method: "POST",
            body: formData
        }
    );

    const data = await response.json();

    alert(
        `Loaded ${data.rows} reviews`
    );

    loadData();
}

let barChartInst, violinChartInst, kwChartInst, catChartInst;

function init() {
   if (!RAW_DATA.length) return;
  const phones = [...new Set(RAW_DATA.map(d=>d.phone))];
  const cats   = [...new Set(RAW_DATA.map(d=>d.category))];
  const ps = document.getElementById('sel-phone');
  
  phones.forEach(p=>{ const o=document.createElement('option');o.value=p;o.textContent=p;ps.appendChild(o); });
  const cs = document.getElementById('sel-cat');
  cats.forEach(c=>{ const o=document.createElement('option');o.value=c;o.textContent=c;cs.appendChild(o); });
  applyFilters();
}

function applyFilters() {
  const phone = document.getElementById('sel-phone').value;
  const sent  = document.getElementById('sel-sent').value;
  const cat   = document.getElementById('sel-cat').value;
  const q     = document.getElementById('search-q').value.toLowerCase().trim();
filtered = RAW_DATA.filter(item => {

    const matchPhone =
        phone === "All" ||
        item.phone === phone;

    const matchSent =
        sent === "All" ||
        item.sentiment === sent;

    const matchCat =
        cat === "All" ||
        item.category === cat;

    const matchSearch =
        !q ||
        item.review.toLowerCase().includes(q);

    return (
        matchPhone &&
        matchSent &&
        matchCat &&
        matchSearch
    );
});
  updateAll();
}

function resetFilters() {
  document.getElementById('sel-phone').value='All';
  document.getElementById('sel-sent').value='All';
  document.getElementById('sel-cat').value='All';
  document.getElementById('search-q').value='';
  applyFilters();
}

function updateAll() {
  updateMetrics();
  updateDonuts();
  updateBar();
  updateViolin();
  updateKeywords();
  updateScoreBars();
  updateCatChart();
  updateReviews();
  updateTable();
  document.getElementById('hdr-count').textContent = `◈ ${filtered.length} reviews analysed`;
}

function cnt(arr, s) { return arr.filter(d=>d.sentiment===s).length; }

function updateMetrics() {
  const total = filtered.length;
  const pos = cnt(filtered,'POSITIVE'), neg = cnt(filtered,'NEGATIVE');
  const sat = total ? ((pos-neg)/total*100).toFixed(1) : 0;
  document.getElementById('m-total').textContent = total;
  document.getElementById('m-pos').textContent   = pos;
  document.getElementById('m-neg').textContent   = neg;
  document.getElementById('m-sat').textContent   = (sat > 0 ? '+' : '') + sat;
  document.getElementById('m-pos-pct').textContent = `▲ ${total?((pos/total)*100).toFixed(1):0}% of total`;
  document.getElementById('m-neg-pct').textContent = `▼ ${total?((neg/total)*100).toFixed(1):0}% of total`;
  const sl = document.getElementById('m-sat-lbl');
  sl.className = 'metric-sub ' + (sat>0?'up':'dn');
  sl.textContent = sat>0 ? 'Net positive trend' : sat<0 ? 'Net negative trend' : 'Balanced';
}

function updateDonuts() {
  const container = document.getElementById('donut-row');
  container.innerHTML = '';
  const phones = [...new Set(filtered.map(d=>d.phone))];
  if (!phones.length) { container.innerHTML = '<p style="color:var(--muted);font-size:0.8rem;">No data</p>'; return; }
  phones.forEach((phone, idx) => {
    const sub = filtered.filter(d=>d.phone===phone);
    const p=cnt(sub,'POSITIVE'), n=cnt(sub,'NEGATIVE'), nu=cnt(sub,'NEUTRAL'), tot=sub.length;
    const pct = tot ? Math.round(p/tot*100) : 0;
    const div = document.createElement('div');
    div.className = 'donut-item';
    div.innerHTML = `<div class="donut-label">${phone}</div><canvas id="dc_${idx}" width="100" height="100" role="img" aria-label="Donut chart for ${phone}: ${pct}% positive"></canvas><div class="donut-pills"><span class="pill pos">✓ ${p}</span><span class="pill neg">✗ ${n}</span><span class="pill neu">~ ${nu}</span></div>`;
    container.appendChild(div);
    requestAnimationFrame(()=>{
      const canvas = document.getElementById(`dc_${idx}`);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const existing = Chart.getChart(canvas);
      if (existing) existing.destroy();
      new Chart(ctx, {
        type:'doughnut',
        data:{ labels:['Positive','Negative','Neutral'], datasets:[{ data:[p,n,nu], backgroundColor:['#2dd4a0','#f0506e','#f5b942'], borderColor:'#111318', borderWidth:3, hoverOffset:4 }] },
        options:{ responsive:false, cutout:'68%', plugins:{ legend:{display:false}, tooltip:{callbacks:{label:c=>`${c.label}: ${c.raw} (${tot?Math.round(c.raw/tot*100):0}%)`}} }, animation:{animateRotate:true,duration:600} }
      });
      ctx.save();
      ctx.font = 'bold 18px Syne, sans-serif';
      ctx.fillStyle = '#e2ddd5';
      ctx.textAlign = 'center';
      ctx.fillText(`${pct}%`, 50, 48);
      ctx.font = '10px Instrument Sans, sans-serif';
      ctx.fillStyle = '#5a6070';
      ctx.fillText('pos', 50, 62);
      ctx.restore();
    });
  });
}
function updateBar() {

    const phones =
    [...new Set(
        filtered.map(d => d.phone)
    )];

    const posData =
    phones.map(p =>
        cnt(
            filtered.filter(d => d.phone === p),
            'POSITIVE'
        )
    );

    const negData =
    phones.map(p =>
        cnt(
            filtered.filter(d => d.phone === p),
            'NEGATIVE'
        )
    );

    const neuData =
    phones.map(p =>
        cnt(
            filtered.filter(d => d.phone === p),
            'NEUTRAL'
        )
    );

    
    
    const datasets = [];

    if (posData.some(v => v > 0)) {

        datasets.push({
            label:'Positive',
            data:posData,
            backgroundColor:'rgba(45,212,160,0.8)',
            borderRadius:8,
            barThickness:80,
            maxBarThickness:80,
            categoryPercentage:0.5,
            barPercentage:0.7,

        });
    }

    if (negData.some(v => v > 0)) {

        datasets.push({
            label:'Negative',
            data:negData,
            backgroundColor:'rgba(240,80,110,0.8)',
            borderRadius:8,
            barThickness:80,
            maxBarThickness:80,
            categoryPercentage:0.5,
            barPercentage:0.7,
        });
    }

    if (neuData.some(v => v > 0)) {

        datasets.push({
            label:'Neutral',
            data:neuData,
            backgroundColor:'rgba(245,185,66,0.7)',
            borderRadius:8,
            barThickness:80,
            maxBarThickness:80,
            categoryPercentage:0.5,
            barPercentage:0.7,
        });
    }

    const canvas =
    document.getElementById('barChart');

    if (barChartInst)
        barChartInst.destroy();

    barChartInst = new Chart(canvas, {

        type:'bar',

        data:{
            labels:phones,
            datasets:datasets
        },

        options:{
            responsive:true,
            maintainAspectRatio:false,

            plugins:{
                legend:{
                    display:false
                }
            },

            scales:{

                x:{
                    offset:true,
                    grid:{
                        color:'rgba(255,255,255,0.04)'
                    },
                    
                    ticks:{
                        color:'#5a6070',
                        font:{size:15}
                    }
                },

                y:{
                   // beginAtZero:true,

                    grid:{
                        color:'rgba(255,255,255,0.04)'
                    },

                    ticks:{
                        color:'#5a6070',
                        font:{size:10}
                    }
                }
            }
        }
    });
}
function updateViolin() {
  const canvas = document.getElementById('violinChart');
  if (violinChartInst) violinChartInst.destroy();
  const sentiments = ['POSITIVE','NEGATIVE','NEUTRAL'];
  const avgs = sentiments.map(s=>{ const sub=filtered.filter(d=>d.sentiment===s); return sub.length ? +(sub.reduce((a,b)=>a+b.score,0)/sub.length).toFixed(2) : 0; });
  violinChartInst = new Chart(canvas, {
    type:'bar',
    data:{ labels:['Positive','Negative','Neutral'], datasets:[{
      label:'Avg Confidence',
      data:avgs,
      backgroundColor:['rgba(45,212,160,0.7)','rgba(240,80,110,0.7)','rgba(245,185,66,0.65)'],
      borderRadius:6
    }]},
    options:{ indexAxis:'y', responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{
      x:{min:0,max:1,grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#5a6070',font:{size:10},callback:v=>v.toFixed(1)}},
      y:{grid:{display:false},ticks:{color:'#9ba3b0',font:{size:11}}}
    }, animation:{duration:500} }
  });
}

function topWords(reviews, n=8) {
  const stop = new Set(['the','a','an','is','it','in','on','of','and','to','was','this','i','my','for','with','not','but','be','have','very','so','too','its','that','are','at','or','all','as','by','from','do','if','we','they','you','he','she','me','us','their','our','has','had','more','much','no','just','than','been','will','up','out','about','would','could','should','got','get','also','am','im','really','after','one','when','her','him','then','only','your','after','its']);
  const map = {};
  reviews.forEach(r=>{ if(typeof r!=='string') return; r.toLowerCase().match(/\b[a-z]{4,}\b/g)?.forEach(w=>{ if(!stop.has(w)) map[w]=(map[w]||0)+1; }); });
  return Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,n);
}

function updateKeywords() {
  const canvas = document.getElementById('kwChart');
  if (kwChartInst) kwChartInst.destroy();
  const posW = topWords(filtered.filter(d=>d.sentiment==='POSITIVE').map(d=>d.review),7);
  const negW = topWords(filtered.filter(d=>d.sentiment==='NEGATIVE').map(d=>d.review),7);
  const labels = [...posW.map(([w])=>w), ...negW.map(([w])=>'- '+w)];
  const data   = [...posW.map(([,c])=>c),  ...negW.map(([,c])=>-c)];
  const colors = [...Array(posW.length).fill('rgba(45,212,160,0.75)'), ...Array(negW.length).fill('rgba(240,80,110,0.75)')];
  kwChartInst = new Chart(canvas, {
    type:'bar',
    data:{ labels, datasets:[{ label:'Mentions', data, backgroundColor:colors, borderRadius:4 }]},
    options:{ indexAxis:'y', responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{
      x:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#5a6070',font:{size:10},callback:v=>Math.abs(v)}},
      y:{grid:{display:false},ticks:{color:'#9ba3b0',font:{size:10}}}
    }, animation:{duration:500} }
  });
}

function updateScoreBars() {
  const phones = [...new Set(RAW_DATA.map(d=>d.phone))];
  const container = document.getElementById('score-bars');
  container.innerHTML = '';
  phones.forEach(p=>{
    const sub = filtered.filter(d=>d.phone===p);
    const avg = sub.length ? (sub.reduce((a,b)=>a+b.score,0)/sub.length) : 0;
    const pct = Math.round(avg*100);
    container.innerHTML += `<div class="score-row"><div class="score-name">${p}</div><div class="score-bar-bg"><div class="score-bar-fill" style="width:${pct}%;background:${pct>80?'#2dd4a0':pct>60?'#f5b942':'#f0506e'};"></div></div><div class="score-pct">${avg.toFixed(2)}</div></div>`;
  });
}

function updateCatChart() {
  const canvas = document.getElementById('catChart');
  if (catChartInst) catChartInst.destroy();
  const cats = [...new Set(filtered.map(d=>d.category))].sort();
  const posD = cats.map(c=>cnt(filtered.filter(d=>d.category===c),'POSITIVE'));
  const negD = cats.map(c=>cnt(filtered.filter(d=>d.category===c),'NEGATIVE'));
  const neuD = cats.map(c=>cnt(filtered.filter(d=>d.category===c),'NEUTRAL'));
  catChartInst = new Chart(canvas, {
    type:'bar',
    data:{ labels:cats, datasets:[
      {label:'Positive',data:posD,backgroundColor:'rgba(45,212,160,0.75)',borderRadius:3},
      {label:'Negative',data:negD,backgroundColor:'rgba(240,80,110,0.75)',borderRadius:3},
      {label:'Neutral', data:neuD,backgroundColor:'rgba(245,185,66,0.65)', borderRadius:3},
    ]},
    options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{
      x:{stacked:true, grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#5a6070',font:{size:10},maxRotation:40}},
      y:{stacked:true, grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#5a6070',font:{size:10}}}
    }, animation:{duration:500} }
  });
}
function renderReviewFeed() {

    const container =
        document.getElementById(
            "review-feed"
        );

    const q =
        document.getElementById(
            "review-search"
        ).value.toLowerCase();

    const limit =
        Number(
            document.getElementById(
                "review-limit"
            ).value
        );

    let data = filtered.filter(r =>
        r.review.toLowerCase().includes(q)
    );

    const totalPages =
        Math.ceil(data.length / limit);

    if (currentPage > totalPages)
        currentPage = 1;

    const start =
        (currentPage - 1) * limit;

    const pageData =
        data.slice(start, start + limit);

    container.innerHTML =
        pageData.map(r => {

            const cls =
                r.sentiment === "POSITIVE"
                ? "pos"
                : r.sentiment === "NEGATIVE"
                ? "neg"
                : "neu";

            return `

            <div
              class="rev-card ${cls}"
              style="
                margin-bottom:12px;
              "
            >

              <div
                style="
                  display:flex;
                  justify-content:space-between;
                  margin-bottom:8px;
                  gap:10px;
                  flex-wrap:wrap;
                "
              >

                <div
                  style="
                    display:flex;
                    gap:8px;
                    align-items:center;
                  "
                >

                  <span class="badge ${cls}">
                    ${r.sentiment}
                  </span>

                  <span
                    style="
                      color:var(--muted);
                      font-size:0.75rem;
                    "
                  >
                    ${r.phone}
                  </span>

                </div>

                <span
                  style="
                    color:var(--muted);
                    font-size:0.72rem;
                  "
                >
                  ${r.score.toFixed(2)}
                </span>

              </div>

              <div class="rev-text">

                ${
                  r.review.length > 220

                  ? r.review.slice(0,220)
                    + "..."

                  : r.review
                }

              </div>

            </div>
            `;
        }).join("");

    document.getElementById(
        "page-indicator"
    ).textContent = `
        Page ${currentPage}
        of ${totalPages || 1}
    `;
}

function nextPage() {

    currentPage++;

    renderReviewFeed();
}

function prevPage() {

    if (currentPage > 1)
        currentPage--;

    renderReviewFeed();
}
let currentPage = 1;
function updateReviews() {
 renderReviewFeed();
}

function revCard(r, cls) {
  const sc = r.score ? r.score.toFixed(2) : '';
  return `<div class="rev-card ${cls}"><div class="rev-text">${r.review}</div><div class="rev-meta"><span class="badge ${cls}">${r.sentiment.charAt(0)+r.sentiment.slice(1).toLowerCase()}</span> <span>${r.phone}</span> · <span>${r.category}</span>${sc?' · <span style="color:var(--muted);">'+sc+'</span>':''}</div></div>`;
}

function updateTable() {

    const tbody =
        document.getElementById("tbl-body");

    const q =
        document.getElementById(
            "table-search"
        ).value.toLowerCase();

    const limit =
        Number(
            document.getElementById(
                "table-limit"
            ).value
        );

    let data = filtered.filter(r =>
        r.review.toLowerCase().includes(q)
    );

    const totalPages =
        Math.ceil(data.length / limit);

    if (currentPage > totalPages)
        currentPage = 1;

    const start =
        (currentPage - 1) * limit;

    const shown =
        data.slice(start, start + limit);

    tbody.innerHTML = shown.map(r => {

        const b =
            r.sentiment === "POSITIVE"
            ? "pos"
            : r.sentiment === "NEGATIVE"
            ? "neg"
            : "neu";

        return `

        <tr>

            <td
              class="review-cell"
              onclick="this.classList.toggle('expanded')"
              style="
                color:#c9c3b8;
              "
            >
              ${r.review}
            </td>

            <td>${r.phone}</td>

            <td>
              <span class="badge ${b}">
                ${r.sentiment}
              </span>
            </td>

            <td>${r.category}</td>

            <td style="font-variant-numeric:tabular-nums;">
              ${
                r.score
                ? r.score.toFixed(2)
                : "—"
              }
            </td>

        </tr>
        `;

    }).join("");

    document.getElementById(
        "tbl-count"
    ).textContent =
        `Showing ${shown.length} of ${data.length} reviews`;

    document.getElementById(
        "table-page"
    ).textContent =
        `Page ${currentPage} of ${totalPages || 1}`;
}

function switchTab(tab, btn) {
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('view-cards').style.display = tab==='cards'?'block':'none';
  document.getElementById('view-table').style.display = tab==='table'?'block':'none';
}

function exportCSV() {
  const rows = [['review','phone','sentiment','category','score']];
  filtered.forEach(r=>rows.push([`"${r.review}"`,r.phone,r.sentiment,r.category,r.score]));
  const blob = new Blob([rows.map(r=>r.join(',')).join('\n')], {type:'text/csv'});
  const a = document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='sentiment_export.csv'; a.click();
}
async function runAI() {

    const body =
        document.getElementById("ai-body");

    const btn =
        document.getElementById("ai-btn-txt");

    btn.innerHTML =
        '<span class="spin"></span>';

    body.textContent =
        "Generating AI summary...";

    try {

        const response =
            await fetch("/ai-summary", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    question:
                    "Summarize the reviews"
                })
            });

        const data =
            await response.json();

        body.textContent =
            data.summary;

    } catch (e) {

        console.error(e);

        body.textContent =
            "Failed to generate summary.";
    }

    btn.textContent =
        "Regenerate Summary";
}async function askChip(q) {

    const body =
        document.getElementById("ai-body");

    const btn =
        document.getElementById("ai-btn-txt");

    btn.innerHTML =
        '<span class="spin"></span>';

    body.textContent =
        "Generating AI insight...";

    try {

        const response =
            await fetch("/ai-summary", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    question: q
                })
            });

        const data =
            await response.json();

        body.textContent =
            data.summary;

    } catch (e) {

        console.error(e);

        body.textContent =
            "Failed to contact local AI.";
    }

    btn.textContent =
        "Regenerate Summary";
}

async function customAISearch() {

    const input =
        document.getElementById(
            "ai-search-input"
        );

    const question =
        input.value.trim();

    if (!question) return;

    const body =
        document.getElementById(
            "ai-body"
        );

    const btn =
        document.getElementById(
            "ai-btn-txt"
        );

    btn.innerHTML =
        '<span class="spin"></span>';

    body.textContent =
        "Generating AI insight...";

    try {

        const response =
            await fetch("/ai-summary", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    question: question
                })
            });

        const data =
            await response.json();

        body.textContent =
            data.summary;

    } catch (e) {

        console.error(e);

        body.textContent =
            "Failed to generate AI response.";
    }

    btn.textContent =
        "Regenerate Summary";
}

function handleAISearch(event){

    if(event.key === "Enter"){

        customAISearch();
    }
}
const metrics = {
    accuracy: 0.8261,
    precision: 0.8290,
    recall: 0.8261,
    f1: 0.8247
};

function setMetric(id, value){

    const pct =
        (value * 100).toFixed(1);

    document.getElementById(
        `${id}-bar`
    ).style.width = `${pct}%`;

    document.getElementById(
        `${id}-text`
    ).innerText = `${pct}%`;
}

setMetric(
    "acc",
    metrics.accuracy
);

setMetric(
    "precision",
    metrics.precision
);

setMetric(
    "recall",
    metrics.recall
);

setMetric(
    "f1",
    metrics.f1
);

