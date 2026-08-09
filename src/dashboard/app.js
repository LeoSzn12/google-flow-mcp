const API_BASE = 'http://localhost:3000';
let activeScriptData = null;

function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

  const btn = Array.from(document.querySelectorAll('.tab-btn')).find(b => b.innerText.toLowerCase().includes(tabName));
  if (btn) btn.classList.add('active');

  const content = document.getElementById(`${tabName}-tab`);
  if (content) content.classList.add('active');

  if (tabName === 'gallery') loadGallery();
}

async function loadStatus() {
  try {
    const res = await fetch(`${API_BASE}/mcp/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'flow_status', arguments: {} })
    });
    if (res.ok) {
      const data = await res.json();
      const statusText = JSON.parse(data.content[0].text);
      document.getElementById('statusText').innerText = `Connected: ${statusText.account}`;
      document.getElementById('planText').innerText = `${statusText.plan} (${statusText.creditsRemaining} Credits)`;
    }
  } catch (err) {}
}

async function generateTrailerScriptUI() {
  const title = document.getElementById('trailerBookTitle').value;
  const platform = document.getElementById('trailerPlatform').value;
  const duration = parseInt(document.getElementById('trailerDuration').value, 10);
  const container = document.getElementById('storyboardShotsContainer');

  container.innerHTML = '<p style="color: var(--accent-cyan);">⌛ Generating viral 30-45s trailer script & rendering storyboard keyframes via Nano Banana Pro...</p>';

  try {
    const res = await fetch(`${API_BASE}/mcp/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'generate_trailer_script',
        arguments: {
          book_title: title,
          target_platform: platform,
          target_duration_seconds: duration,
        }
      })
    });

    if (res.ok) {
      const data = await res.json();
      activeScriptData = JSON.parse(data.content[0].text);
      renderStoryboardReview(activeScriptData);
      document.getElementById('renderTrailerBtn').disabled = false;
    }
  } catch (err) {
    container.innerHTML = `<p style="color: #ef4444;">Error generating trailer script: ${err.message}</p>`;
  }
}

function renderStoryboardReview(script) {
  const container = document.getElementById('storyboardShotsContainer');
  container.innerHTML = '';

  script.shots.forEach((shot, index) => {
    const shotCard = document.createElement('div');
    shotCard.style.cssText = 'background: rgba(15, 23, 42, 0.8); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 16px; display: grid; grid-template-columns: 180px 1fr; gap: 16px; align-items: center;';

    shotCard.innerHTML = `
      <div>
        <img src="${shot.frame_url}" style="width: 100%; height: 220px; object-fit: cover; border-radius: 10px;" alt="Shot ${shot.shot_number}">
      </div>
      <div style="display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <strong style="color: var(--accent-cyan);">SHOT ${shot.shot_number} (${shot.duration_seconds}s) — ${shot.timecode}</strong>
          <label><input type="checkbox" checked id="approve_shot_${shot.shot_number}"> Approved for Video</label>
        </div>
        <p style="font-size: 0.88rem; color: var(--text-main); font-weight: 600;">${shot.audio_voiceover_hook}</p>
        <p style="font-size: 0.82rem; color: var(--text-muted);">${shot.action_prompt}</p>
        <div style="font-size: 0.78rem; color: #a5b4fc;">🎥 Camera: ${shot.camera_movement}</div>
      </div>
    `;
    container.appendChild(shotCard);
  });
}

async function renderApprovedTrailerUI() {
  if (!activeScriptData) return;
  const btn = document.getElementById('renderTrailerBtn');
  btn.disabled = true;
  btn.innerText = '⌛ Rendering Veo 3.1 Clips...';

  const approvedShots = activeScriptData.shots.map(shot => ({
    shot_number: shot.shot_number,
    frame_media_id_or_url: shot.frame_url,
    prompt: shot.action_prompt,
    duration_seconds: shot.duration_seconds,
  }));

  try {
    const res = await fetch(`${API_BASE}/mcp/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'render_approved_trailer_videos',
        arguments: {
          approved_shots: approvedShots,
          output_folder: './media/trailer_clips',
        }
      })
    });

    if (res.ok) {
      alert('🎉 Trailer video clips successfully rendered & saved to ./media/trailer_clips/!');
      loadGallery();
    }
  } catch (err) {
    alert('Error rendering videos: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '🚀 Step 2: Approve & Render Veo 3.1 Videos';
  }
}

loadStatus();
