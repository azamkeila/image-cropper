import { useState, useRef, useEffect } from 'react';
import { previewCrop, generateCrop, saveConfig, updateConfig } from './api';

export default function App() {
  const [imageFile, setImageFile] = useState(null);   
  const [imageUrl, setImageUrl] = useState(null);     

  const canvasRef = useRef(null);
  const [cropRect, setCropRect] = useState(null);     
  const dragging = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const autoScrollRaf = useRef(null);
  const autoScrollVy = useRef(0);
  const lastMouseEvent = useRef(null);

  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState('');         
  const [error, setError] = useState('');

  const [showConfig, setShowConfig] = useState(false);
  const [scaleDown, setScaleDown] = useState(0.1);
  const [logoPosition, setLogoPosition] = useState('bottom-right');
  const [logoFile, setLogoFile] = useState(null);
  const [configId, setConfigId] = useState(null);
  const [configMsg, setConfigMsg] = useState('');

  useEffect(() => {
    if (!imageUrl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      if (cropRect) {
        ctx.strokeStyle = '#00aaff';
        ctx.lineWidth = Math.max(2, img.width / 300);
        ctx.strokeRect(cropRect.x, cropRect.y, cropRect.width, cropRect.height);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(0, 0, canvas.width, cropRect.y);
        ctx.fillRect(0, cropRect.y, cropRect.x, cropRect.height);
        ctx.fillRect(cropRect.x + cropRect.width, cropRect.y, canvas.width - cropRect.x - cropRect.width, cropRect.height);
        ctx.fillRect(0, cropRect.y + cropRect.height, canvas.width, canvas.height - cropRect.y - cropRect.height);
      }
    };
    img.src = imageUrl;
  }, [imageUrl, cropRect]);

  function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setImageUrl(URL.createObjectURL(file));
    setCropRect(null);
    setPreviewUrl(null);
    setError('');
  }


  function getImagePos(e) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const rawX = (e.clientX - rect.left) * scaleX;
    const rawY = (e.clientY - rect.top) * scaleY;
    return {
      x: Math.round(Math.max(0, Math.min(canvas.width, rawX))),
      y: Math.round(Math.max(0, Math.min(canvas.height, rawY))),
    };
  }

  function updateCropFromEvent(e) {
    const pos = getImagePos(e);
    const x = Math.min(startPos.current.x, pos.x);
    const y = Math.min(startPos.current.y, pos.y);
    const width = Math.abs(pos.x - startPos.current.x);
    const height = Math.abs(pos.y - startPos.current.y);
    setCropRect({ x, y, width, height });
  }

  function stopAutoScroll() {
    autoScrollVy.current = 0;
    if (autoScrollRaf.current) {
      cancelAnimationFrame(autoScrollRaf.current);
      autoScrollRaf.current = null;
    }
  }

  function autoScrollTick() {
    if (!dragging.current || autoScrollVy.current === 0) {
      autoScrollRaf.current = null;
      return;
    }
    window.scrollBy(0, autoScrollVy.current);
    if (lastMouseEvent.current) updateCropFromEvent(lastMouseEvent.current);
    autoScrollRaf.current = requestAnimationFrame(autoScrollTick);
  }

  function updateAutoScroll(e) {
    const edge = 60;        
    const maxSpeed = 20;    
    const vh = window.innerHeight;
    let vy = 0;
    if (e.clientY > vh - edge) {
      vy = Math.ceil(((e.clientY - (vh - edge)) / edge) * maxSpeed);
    } else if (e.clientY < edge) {
      vy = -Math.ceil(((edge - e.clientY) / edge) * maxSpeed);
    }
    autoScrollVy.current = vy;
    if (vy !== 0 && !autoScrollRaf.current) {
      autoScrollRaf.current = requestAnimationFrame(autoScrollTick);
    }
  }

  function onMouseDown(e) {
    if (!imageUrl) return;
    dragging.current = true;
    startPos.current = getImagePos(e);
    setCropRect(null);
  }


  useEffect(() => {
    function handleMove(e) {
      if (!dragging.current) return;
      lastMouseEvent.current = e;
      updateCropFromEvent(e);
      updateAutoScroll(e);
    }
    function handleUp() {
      if (!dragging.current) return;
      dragging.current = false;
      lastMouseEvent.current = null;
      stopAutoScroll();
    }
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      stopAutoScroll();
    };
  }, []);

  async function handlePreview() {
    if (!imageFile || !cropRect || cropRect.width < 2 || cropRect.height < 2) {
      setError('Upload an image and drag a crop area first.');
      return;
    }
    setError('');
    setLoading('preview');
    try {
      const url = await previewCrop(imageFile, cropRect);
      setPreviewUrl(url);
    } catch {
      setError('Preview failed. Is the backend running?');
    }
    setLoading('');
  }

  async function handleGenerate() {
    if (!imageFile || !cropRect || cropRect.width < 2 || cropRect.height < 2) {
      setError('Upload an image and drag a crop area first.');
      return;
    }
    setError('');
    setLoading('generate');
    try {
      const url = await generateCrop(imageFile, cropRect);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cropped.png';
      a.click();
    } catch {
      setError('Generate failed. Is the backend running?');
    }
    setLoading('');
  }

  async function handleSaveConfig() {
    setConfigMsg('');
    try {
      if (configId) {
        await updateConfig(configId, scaleDown, logoPosition, logoFile);
        setConfigMsg('Config updated!');
      } else {
        const result = await saveConfig(scaleDown, logoPosition, logoFile);
        setConfigId(result.id);
        setConfigMsg('Config saved!');
      }
    } catch {
      setConfigMsg('Failed to save config.');
    }
  }

  return (
    <div className="app">
      <h1>Image Cropper</h1>

      <section className="section">
        <label className="upload-label">
          <span>Upload PNG image</span>
          <input type="file" accept="image/png" onChange={handleImageUpload} />
        </label>
      </section>

      {imageUrl && (
        <section className="section">
          <p className="hint">Drag on the image to select a crop area</p>
          <div className="canvas-wrapper">
            <canvas
              ref={canvasRef}
              onMouseDown={onMouseDown}
              style={{ cursor: 'crosshair', maxWidth: '100%' }}
            />
          </div>
        </section>
      )}

      {imageUrl && (
        <section className="section actions">
          <button onClick={handlePreview} disabled={!!loading}>
            {loading === 'preview' ? 'Loading…' : 'Preview'}
          </button>
          <button onClick={handleGenerate} disabled={!!loading} className="btn-primary">
            {loading === 'generate' ? 'Loading…' : 'Generate & Download'}
          </button>
        </section>
      )}

      {error && <p className="error">{error}</p>}

      {previewUrl && (
        <section className="section">
          <h2>Preview (5% scale)</h2>
          <img src={previewUrl} alt="preview" style={{ imageRendering: 'pixelated' }} />
        </section>
      )}

      <section className="section">
        <button className="btn-link" onClick={() => setShowConfig(!showConfig)}>
          {showConfig ? 'Hide' : 'Show'} Logo Configuration
        </button>

        {showConfig && (
          <div className="config-panel">
            <label>
              Scale Down (max 0.25)
              <input
                type="number"
                min="0.01"
                max="0.25"
                step="0.01"
                value={scaleDown}
                onChange={(e) => setScaleDown(parseFloat(e.target.value))}
              />
            </label>

            <label>
              Logo Position
              <select value={logoPosition} onChange={(e) => setLogoPosition(e.target.value)}>
                <option value="top-left">Top Left</option>
                <option value="top-right">Top Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-right">Bottom Right</option>
                <option value="center">Center</option>
              </select>
            </label>

            <label>
              Logo Image (PNG)
              <input
                type="file"
                accept="image/png"
                onChange={(e) => setLogoFile(e.target.files[0] || null)}
              />
            </label>

            <button onClick={handleSaveConfig}>
              {configId ? 'Update Config' : 'Save Config'}
            </button>

            {configMsg && <p className="config-msg">{configMsg}</p>}
          </div>
        )}
      </section>
    </div>
  );
}
