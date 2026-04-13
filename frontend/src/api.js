function rectToCoordinates(rect) {
  return [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height },
    { x: rect.x, y: rect.y + rect.height },
  ];
}

export async function previewCrop(imageFile, rect) {
  const formData = new FormData();
  formData.append('image', imageFile);
  formData.append('coordinates', JSON.stringify(rectToCoordinates(rect)));

  const res = await fetch('/api/image/preview', { method: 'POST', body: formData });
  if (!res.ok) throw new Error('Preview failed');
  return URL.createObjectURL(await res.blob());
}

export async function generateCrop(imageFile, rect) {
  const formData = new FormData();
  formData.append('image', imageFile);
  formData.append('coordinates', JSON.stringify(rectToCoordinates(rect)));

  const res = await fetch('/api/image/generate', { method: 'POST', body: formData });
  if (!res.ok) throw new Error('Generate failed');
  return URL.createObjectURL(await res.blob());
}

export async function saveConfig(scaleDown, logoPosition, logoImageFile) {
  const formData = new FormData();
  formData.append('scaleDown', scaleDown);
  formData.append('logoPosition', logoPosition);
  if (logoImageFile) formData.append('logoImage', logoImageFile);

  const res = await fetch('/api/config', { method: 'POST', body: formData });
  if (!res.ok) throw new Error('Save config failed');
  return res.json();
}

export async function updateConfig(id, scaleDown, logoPosition, logoImageFile) {
  const formData = new FormData();
  formData.append('scaleDown', scaleDown);
  formData.append('logoPosition', logoPosition);
  if (logoImageFile) formData.append('logoImage', logoImageFile);

  const res = await fetch(`/api/config/${id}`, { method: 'PUT', body: formData });
  if (!res.ok) throw new Error('Update config failed');
  return res.json();
}
