// app.js — PhotoTrail demo (client-side)
// Simple stories storage in localStorage. Photos are stored as data URLs (for demo only).
const storiesKey = 'pt_stories_v1';
const el = id => document.getElementById(id);
const storyListEl = el('storyList');
const searchBox = el('searchBox');
const filterSelect = el('filterSelect');
const clearBtn = el('clearBtn');
const createBtn = el('createBtn');
const modal = el('modal');
const modalBody = el('modalBody');
const closeModal = el('closeModal');

let stories = JSON.parse(localStorage.getItem(storiesKey) || '[]');

function init(){
  renderStories(stories);
  populateFilters();
  attachEvents();
}

function attachEvents(){
  searchBox.addEventListener('input', applyFilters);
  clearBtn.addEventListener('click', ()=> { searchBox.value=''; filterSelect.value=''; renderStories(stories); });
  createBtn.addEventListener('click', ()=> showCreateForm());
  closeModal.addEventListener('click', ()=> modal.classList.add('hidden'));
}

function populateFilters(){
  const tags = [...new Set(stories.flatMap(s => s.tags || []))];
  filterSelect.innerHTML = '<option value="">All Themes</option>';
  tags.forEach(t => { const o = document.createElement('option'); o.value=t; o.textContent=t; filterSelect.appendChild(o); });
  filterSelect.addEventListener('input', applyFilters);
}

function renderStories(list){
  storyListEl.innerHTML = '';
  if(!list.length){ storyListEl.innerHTML = '<p class="muted">No stories yet. Create one to get started.</p>'; return; }
  list.forEach(s => {
    const card = document.createElement('div'); card.className='card';
    const img = document.createElement('img');
    img.src = s.photos && s.photos[0] ? s.photos[0] : 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="140"></svg>';
    card.innerHTML = `<div style="flex:1">
        <h4>${s.title}</h4>
        <div class="muted">${s.location} · ${new Date(s.date).toLocaleDateString()}</div>
        <div class="meta">${s.caption ? s.caption.slice(0,120) : ''}</div>
      </div>`;
    card.prepend(img);
    card.addEventListener('click', ()=> showDetails(s.id));
    storyListEl.appendChild(card);
  });
}

function applyFilters(){
  const q = searchBox.value.trim().toLowerCase();
  const tag = filterSelect.value;
  const filtered = stories.filter(s => {
    if(q && !(s.title.toLowerCase().includes(q) || (s.caption||'').toLowerCase().includes(q) || (s.location||'').toLowerCase().includes(q))) return false;
    if(tag && !(s.tags || []).includes(tag)) return false;
    return true;
  });
  renderStories(filtered);
}

function showCreateForm(){
  modalBody.innerHTML = `<h2>Create Photo Story</h2>
    <form id="storyForm">
      <label>Title<br><input type="text" name="title" required></label><br><br>
      <label>Location (city/place)<br><input type="text" name="location" required></label><br><br>
      <label>Date of travel<br><input type="date" name="date" required></label><br><br>
      <label>Caption / Intro<br><textarea name="caption" rows="3"></textarea></label><br><br>
      <label>Tags (comma separated)<br><input type="text" name="tags" placeholder="e.g. beach, mountains"></label><br><br>
      <label>Upload photos (multiple)<br><input type="file" name="photos" accept="image/*" multiple required></label><br><br>
      <label>Tagged locations (simple list)<br><input type="text" name="places" placeholder="e.g. Paris:48.85,2.35; Louvre"></label><br><br>
      <button class="btn" type="submit">Save Story</button>
    </form>`;
  modal.classList.remove('hidden');

  const form = modalBody.querySelector('#storyForm');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(form);
    const title = fd.get('title');
    const location = fd.get('location');
    const date = fd.get('date');
    const caption = fd.get('caption');
    const tags = (fd.get('tags')||'').split(',').map(t=>t.trim()).filter(Boolean);
    const placesRaw = fd.get('places') || '';
    const places = parsePlaces(placesRaw);
    const photoFiles = form.querySelector('input[name="photos"]').files;
    const photos = await filesToDataURLs(photoFiles);
    const story = {
      id: 's'+Date.now(),
      title, location, date, caption, tags, photos, places
    };
    stories.push(story);
    localStorage.setItem(storiesKey, JSON.stringify(stories));
    populateFilters();
    renderStories(stories);
    modal.classList.add('hidden');
    alert('Story saved locally.');
  }, {once:true});
}

function parsePlaces(raw){
  // simple parser: "PlaceName:lat,lng;Another:lat,lng"
  if(!raw.trim()) return [];
  return raw.split(';').map(p=>{
    const parts = p.split(':');
    return { name: parts[0] ? parts[0].trim() : '', coords: parts[1] ? parts[1].trim() : ''};
  }).filter(Boolean);
}

function filesToDataURLs(fileList){
  const readers = Array.from(fileList).map(f => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = ()=> res(r.result);
    r.onerror = rej;
    r.readAsDataURL(f);
  }));
  return Promise.all(readers);
}

function showDetails(id){
  const s = stories.find(x=>x.id===id);
  modalBody.innerHTML = `<h2>${s.title}</h2>
    <div class="muted">${s.location} · ${new Date(s.date).toLocaleDateString()}</div>
    <p>${s.caption || ''}</p>
    <div class="photos">${(s.photos || []).map(p=>'<img src="'+p+'" class="photoThumb">').join('')}</div>
    <hr>
    <h3>Tagged places</h3>
    <ul>${(s.places || []).map(p=>'<li>'+escapeHtml(p.name)+' '+(p.coords?('· '+escapeHtml(p.coords)):'')+'</li>').join('')}</ul>
    <div style="margin-top:10px"><button id="closeView" class="btn secondary">Close</button></div>`;
  modal.classList.remove('hidden');
  document.getElementById('closeView').addEventListener('click', ()=> modal.classList.add('hidden'), {once:true});
}

function escapeHtml(str){ return (str||'').replace(/[&<>"']/g, c=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

init();
