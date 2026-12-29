const get = (id) => document.getElementById(id);
const pages = [...document.querySelectorAll('.page')];
const links = [...document.querySelectorAll('.top nav a')];
const siteMenu = get('site-menu');
siteMenu.querySelector('nav').addEventListener('click', (event) => {
  if (!event.target.closest('a')) return;
  siteMenu.open = false;
  siteMenu.querySelector('summary').focus();
});
document.addEventListener('click', (event) => {
  if (siteMenu.open && !siteMenu.contains(event.target)) siteMenu.open = false;
});
document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.key !== 'Escape' || !siteMenu.open || document.querySelector('dialog[open]')) return;
  siteMenu.open = false;
  siteMenu.querySelector('summary').focus();
});
const colors = { lime: '#fffdf5', lavender: '#a77d60', peach: '#ebbeaa' };
const defaultName = '小临';
const expressions = new Set([...document.querySelectorAll('[name=expression]')].map((option) => option.value));
const defaultExpression = expressions.values().next().value;
const accessories = new Set([...document.querySelectorAll('[name=accessory]')].map((option) => option.value));
const accessoryPositions = new Map();
const backgrounds = new Set([...document.querySelectorAll('[name=background]')].map((option) => option.value));
const defaultBackground = 'night';
const isBackgroundPhoto = (value) => typeof value === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value);
const isSkinColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const isExpressionDrawing = (value) => typeof value === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(value);
let skinPhoto = "";
const defaultCompanion = { name: defaultName, color: 'lime', expression: defaultExpression, background: defaultBackground, outfit: 'none' };
let companion = { ...defaultCompanion };
const archiveKey = 'linban-companion-archive';
let companionArchive = [];
let activeCompanionName = '';

try {
  const archive = JSON.parse(localStorage.getItem(archiveKey));
  if (Array.isArray(archive?.entries)) companionArchive = archive.entries.slice(0, 6);
  const legacy = JSON.parse(localStorage.getItem('linban-companion'));
  const saved = companionArchive.find((entry) => entry.name === archive?.active) ?? companionArchive[0]
    ?? (Array.isArray(archive?.entries) ? null : legacy);
  if (typeof saved?.name === 'string' && saved.name.trim() && (Object.hasOwn(colors, saved.color) || (saved.color === 'custom' && (isSkinColor(saved.skin) || isBackgroundPhoto(saved.skinPhoto))))) {
    const photo = isBackgroundPhoto(saved.photo) ? saved.photo : '';
    skinPhoto = isBackgroundPhoto(saved.skinPhoto) ? saved.skinPhoto : '';
    if (skinPhoto || isSkinColor(saved.skin)) colors.custom = skinPhoto ? '#fffdf5' : saved.skin;
    companion = {
      name: saved.name.trim().slice(0, 12),
      color: saved.color,
      outfit: ['santa', 'fortune', 'tree'].includes(saved.outfit) ? saved.outfit : 'none',
      accessory: accessories.has(saved.accessory) ? saved.accessory : 'none',
      accessoryPosition: Number.isFinite(saved.accessoryPosition?.x) && Number.isFinite(saved.accessoryPosition?.y)
        ? saved.accessoryPosition : null,
      expression: expressions.has(saved.expression) ? saved.expression : defaultExpression,
      expressionDrawing: saved.expressionDrawing,
      background: backgrounds.has(saved.background) && (saved.background !== 'photo' || photo)
        ? saved.background : defaultBackground,
      photo, skinPhoto, skin: colors.custom
    };
    activeCompanionName = companion.name;
    if (!companionArchive.length) companionArchive = [{ ...companion }];
  }
} catch {
  // The preview also works when storage is unavailable.
}

const nickname = get('nickname');
const form = get('character-form');
let expressionDrawing = '';
let backgroundPhoto = companion.photo || '';
const photoDialog = get('background-camera-dialog');
const photoVideo = get('background-camera-video');
const skinGuide = get('skin-guide');
const skinCapture = get('skin-capture');
const skinRatio = 420 / 463;
const skinZoom = get('skin-zoom');
const skinZoomControls = get('skin-zoom-controls');
let skinPan = { x: 0, y: 0 };
let skinDrag;

function skinCaptureScale() {
  return Math.min(skinCapture.clientWidth / skinCapture.width,
    skinCapture.clientHeight / skinCapture.height);
}

function updateSkinGuide() {
  skinGuide.toggleAttribute('hidden', photoPurpose !== 'skin');
  skinZoomControls.hidden = photoPurpose !== 'skin' || skinCapture.hidden;
  const frozen = !skinCapture.hidden;
  const source = frozen ? skinCapture : photoVideo;
  const sourceWidth = frozen ? skinCapture.width : photoVideo.videoWidth;
  const sourceHeight = frozen ? skinCapture.height : photoVideo.videoHeight;
  if (photoPurpose !== 'skin' || source.hidden || !sourceWidth) {
    skinGuide.style.removeProperty('width');
    skinGuide.style.removeProperty('height');
    return;
  }
  const scale = Math.min(source.clientWidth / sourceWidth, source.clientHeight / sourceHeight);
  const width = Math.min(sourceWidth, sourceHeight * skinRatio) * scale;
  const height = width / skinRatio;
  skinGuide.style.width = width + 'px';
  skinGuide.style.height = height + 'px';
  if (!frozen) return;
  const zoom = Number(skinZoom.value);
  const maxX = Math.max(0, (sourceWidth * scale * zoom - width) / 2);
  const maxY = Math.max(0, (sourceHeight * scale * zoom - height) / 2);
  skinPan.x = Math.max(-maxX, Math.min(maxX, skinPan.x));
  skinPan.y = Math.max(-maxY, Math.min(maxY, skinPan.y));
  skinCapture.style.transform = 'translate(' + skinPan.x + 'px, ' + skinPan.y + 'px) scale(' + zoom + ')';
}
const skinGuideObserver = new ResizeObserver(updateSkinGuide);
skinGuideObserver.observe(photoVideo);
skinGuideObserver.observe(skinCapture);
skinZoom.addEventListener('input', updateSkinGuide);
skinCapture.addEventListener('pointerdown', (event) => {
  if (photoPurpose !== 'skin' || !event.isPrimary || event.button !== 0) return;
  skinDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: skinPan.x, panY: skinPan.y };
  skinCapture.setPointerCapture(event.pointerId);
});
skinCapture.addEventListener('pointermove', (event) => {
  if (event.pointerId !== skinDrag?.id) return;
  skinPan.x = skinDrag.panX + event.clientX - skinDrag.x;
  skinPan.y = skinDrag.panY + event.clientY - skinDrag.y;
  updateSkinGuide();
});
skinCapture.addEventListener('lostpointercapture', () => { skinDrag = undefined; });
const photoStatus = get('background-camera-status');
const photoShutter = get('background-camera-shutter');
const photoFile = get('background-photo-file');
let photoSession = 0;
let photoPurpose = 'background';
const camera = get('camera');
const arBackgroundStage = get('stage');
let arBackgroundChanging = false;

async function nextArBackground() {
  if (!camera.hidden || arBackgroundChanging) return;
  const options = [...form.querySelectorAll('[name="background"]')]
    .filter((option) => option.value !== 'photo' || companion.photo);
  const index = options.findIndex((option) => option.value === arBackgroundStage.dataset.background);
  const next = options[(index + 1) % options.length].value;
  const oldBackground = getComputedStyle(arBackgroundStage).background;
  arBackgroundStage.dataset.background = next;
  companion.background = next;
  form.elements.background.value = next;
  updatePreview();
  if (reducedMotion.matches) return;

  const newBackground = getComputedStyle(arBackgroundStage).background;
  const oldStamp = document.createElement('div');
  const newStamp = document.createElement('div');
  for (const [stamp, background] of [[oldStamp, oldBackground], [newStamp, newBackground]]) {
    stamp.className = 'ar-background-stamp';
    stamp.setAttribute('aria-hidden', 'true');
    stamp.style.background = background;
  }
  arBackgroundChanging = true;
  arBackgroundStage.classList.add('ar-background-changing');
  arBackgroundStage.prepend(oldStamp, newStamp);
  const timing = { duration: 680, easing: 'cubic-bezier(.25,.65,.3,1)', fill: 'both' };
  try {
    await Promise.all([
      oldStamp.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(103%)' }], timing).finished,
      newStamp.animate([{ transform: 'translateY(-103%)' }, { transform: 'translateY(0)' }], timing).finished
    ]);
  } finally {
    oldStamp.remove();
    newStamp.remove();
    arBackgroundStage.classList.remove('ar-background-changing');
    arBackgroundChanging = false;
  }
}

get('ar-next-background').addEventListener('click', nextArBackground);
const cameraStatus = get('camera-status');
const arCameraMode = get('ar-camera-mode');
const arJoystick = get('ar-joystick');
const arZoomControls = get('ar-zoom-controls');
let cameraStream;
let cameraRequest = 0;

function setExpression(avatar, expression, drawing) {
  const face = avatar.querySelector('.paper-face');
  face.querySelector('image')?.remove();
  face.querySelector('use').setAttribute('href', '#face-' + (expression === 'drawn' ? 'none' : expression));
  if (expression === 'drawn' && isExpressionDrawing(drawing)) {
    const image = document.createElementNS(face.namespaceURI, 'image');
    image.setAttribute('width', '100%');
    image.setAttribute('height', '100%');
    image.setAttribute('href', drawing);
    face.append(image);
  }
}

const expressionDialog = get('draw-expression-dialog');
const expressionCanvas = get('draw-expression-canvas');
const expressionBrush = expressionCanvas.getContext('2d');
const expressionApply = get('draw-expression-apply');
const expressionOpen = get('draw-expression-open');
let expressionStroke;

function clearExpressionCanvas() {
  expressionBrush.clearRect(0, 0, expressionCanvas.width, expressionCanvas.height);
  expressionApply.disabled = true;
  expressionStroke = undefined;
}

expressionOpen.addEventListener('click', async () => {
  clearExpressionCanvas();
  if (expressionDrawing) {
    const image = new Image();
    image.src = expressionDrawing;
    try {
      await image.decode();
      expressionBrush.drawImage(image, 0, 0);
      expressionApply.disabled = false;
    } catch {
      // A stored drawing that cannot be decoded leaves a fresh canvas.
    }
  }
  if (!expressionDialog.open) expressionDialog.showModal();
});

function expressionPoint(event) {
  const bounds = expressionCanvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * expressionCanvas.width / bounds.width,
    y: (event.clientY - bounds.top) * expressionCanvas.height / bounds.height
  };
}

expressionCanvas.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  expressionCanvas.setPointerCapture(event.pointerId);
  const { x, y } = expressionPoint(event);
  expressionStroke = { id: event.pointerId, x, y };
  expressionBrush.fillStyle = '#634130';
  expressionBrush.beginPath();
  expressionBrush.arc(x, y, 4, 0, Math.PI * 2);
  expressionBrush.fill();
  expressionApply.disabled = false;
});

expressionCanvas.addEventListener('pointermove', (event) => {
  if (event.pointerId !== expressionStroke?.id) return;
  const { x, y } = expressionPoint(event);
  expressionBrush.strokeStyle = '#634130';
  expressionBrush.lineWidth = 8;
  expressionBrush.lineCap = 'round';
  expressionBrush.beginPath();
  expressionBrush.moveTo(expressionStroke.x, expressionStroke.y);
  expressionBrush.lineTo(x, y);
  expressionBrush.stroke();
  expressionStroke = { id: event.pointerId, x, y };
});
expressionCanvas.addEventListener('lostpointercapture', () => { expressionStroke = undefined; });
get('draw-expression-clear').addEventListener('click', clearExpressionCanvas);
get('draw-expression-cancel').addEventListener('click', () => expressionDialog.close());
expressionApply.addEventListener('click', () => {
  expressionDrawing = expressionCanvas.toDataURL('image/png');
  form.elements.expression.value = 'drawn';
  form.dispatchEvent(new Event('input'));
  expressionDialog.close();
});

function setAccessory(avatar, accessory, position) {
  avatar.querySelector('.avatar-accessory')?.remove();
  if (!accessory || accessory === 'none') return;
  const image = document.createElement('img');
  image.className = 'avatar-accessory';
  image.dataset.kind = accessory;
  image.alt = '';
  image.draggable = false;
  image.src = 'accessory-' + accessory + '.png';
  const place = ({ x, y }) => {
    image.style.left = x * 100 + '%';
    image.style.top = y * 100 + '%';
  };
  if (position) place(position);
  avatar.append(image);
  if (avatar.id !== 'character-avatar') return;

  let drag;
  image.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const current = accessoryPositions.get(accessory) ?? {
      x: .5, y: accessory === 'ears' ? .04 : accessory === 'glasses' ? .22 : .31
    };
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, current };
    image.setPointerCapture(event.pointerId);
  });
  image.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id || !avatar.clientWidth || !avatar.clientHeight) return;
    const next = {
      x: Math.max(.06, Math.min(.94, drag.current.x + (event.clientX - drag.x) / avatar.clientWidth)),
      y: Math.max(-.12, Math.min(.97, drag.current.y + (event.clientY - drag.y) / avatar.clientHeight))
    };
    accessoryPositions.set(accessory, next);
    place(next);
  });
  image.addEventListener('lostpointercapture', () => { drag = undefined; });
  image.addEventListener('click', (event) => event.stopPropagation());
}

function updatePreview() {
  const preview = get('character-avatar');
  const color = form.elements.color.value;
  preview.style.setProperty('--pet', colors[color]);
  preview.dataset.paperColor = color;
  preview.dataset.outfit = form.elements.outfit.value;
  const accessory = form.elements.accessory.value;
  setAccessory(preview, accessory, accessoryPositions.get(accessory));
  const customSkin = get('custom-skin-option');
  customSkin.hidden = !colors.custom;
  preview.style.setProperty('--skin-photo', skinPhoto ? 'url("' + skinPhoto + '")' : 'none');
  customSkin.style.setProperty('--skin-photo', skinPhoto ? 'url("' + skinPhoto + '")' : 'none');
  customSkin.style.setProperty('--sample-color', colors.custom ?? 'transparent');
  setExpression(preview, form.elements.expression.value, expressionDrawing);
  expressionOpen.setAttribute('aria-pressed', String(form.elements.expression.value === 'drawn'));
  const stage = get('character-preview');
  stage.dataset.background = form.elements.background.value;
  stage.style.setProperty('--photo-background', backgroundPhoto ? 'url("' + backgroundPhoto + '")' : 'none');
  companion.background = stage.dataset.background;
  companion.photo = backgroundPhoto;
  arBackgroundStage.dataset.background = companion.background;
  arBackgroundStage.style.setProperty('--photo-background', backgroundPhoto ? 'url("' + backgroundPhoto + '")' : 'none');
  get('photo-option').hidden = !backgroundPhoto;
  if (backgroundPhoto) get('photo-thumbnail').src = backgroundPhoto;
  else get('photo-thumbnail').removeAttribute('src');
}

function renderCompanion() {
  document.documentElement.style.setProperty('--pet', colors[companion.color]);
  document.documentElement.dataset.paperColor = companion.color;
  document.documentElement.style.setProperty('--skin-photo', skinPhoto ? 'url("' + skinPhoto + '")' : 'none');
  get('stage-name').textContent = companion.name;
  const arStage = get('stage');
  arStage.dataset.background = companion.background;
  arStage.style.setProperty('--photo-background', companion.photo ? 'url("' + companion.photo + '")' : 'none');
  nickname.value = companion.name;
  form.elements.color.value = companion.color;
  form.elements.outfit.value = companion.outfit;
  form.elements.accessory.value = companion.accessory ?? 'none';
  if (companion.accessoryPosition) accessoryPositions.set(companion.accessory, companion.accessoryPosition);
  setAccessory(get('avatar-button').querySelector('.avatar'), companion.accessory, companion.accessoryPosition);
  get('avatar-button').querySelector('.avatar').dataset.outfit = companion.outfit;
  expressionDrawing = isExpressionDrawing(companion.expressionDrawing) ? companion.expressionDrawing : '';
  form.elements.expression.value = companion.expression === 'drawn' && !expressionDrawing
    ? defaultExpression : companion.expression;
  form.elements.background.value = companion.background;
  setExpression(get('avatar-button').querySelector('.avatar'), form.elements.expression.value, expressionDrawing);
  updatePreview();
  renderCompanionArchive();
}

function renderCompanionArchive() {
  const archiveList = get('character-archive-list');
  archiveList.replaceChildren(...companionArchive.map(({ name }) => {
    const item = document.createElement('li');
    item.textContent = name;
    return item;
  }));
  archiveList.hidden = companionArchive.length === 0;
  get('character-archive-count').textContent = companionArchive.length
    ? '已保存 ' + companionArchive.length + ' / 6 位伙伴'
    : '暂无存档，可保存 6 位伙伴';
  for (const id of ['house-companion-save', 'ar-companion-save']) {
    const picker = get(id);
    picker.replaceChildren(...companionArchive.map(({ name }) => new Option(name, name)));
    if (!companionArchive.length) picker.add(new Option('暂无存档', ''));
    picker.disabled = !companionArchive.length;
    picker.value = activeCompanionName;
  }
  for (const button of document.querySelectorAll('[data-delete-companion]')) {
    button.disabled = !activeCompanionName;
  }
  const house = document.querySelector('.house-layout');
  house.querySelector('.house-saved-avatar')?.remove();
  if (activeCompanionName) {
    const avatar = get('avatar-button').querySelector('.avatar').cloneNode(true);
    avatar.className = 'avatar house-saved-avatar';
    avatar.querySelectorAll('.rest-chair, .sleep-pillow, .sleep-blanket').forEach((prop) => prop.remove());
    avatar.setAttribute('aria-label', '和' + companion.name + '打招呼，或用方向键移动');
    avatar.setAttribute('role', 'button');
    avatar.tabIndex = 0;
    house.append(avatar);
    enableHouseCompanionMovement(avatar, house);
  }
}

get('character-archive-toggle').addEventListener('click', (event) => {
  const archive = get('character-archive');
  archive.hidden = !archive.hidden;
  event.currentTarget.setAttribute('aria-expanded', String(!archive.hidden));
});

function enableHouseCompanionMovement(avatar, house) {
  let drag;
  let moved = false;
  const move = (x, y) => {
    const left = Math.max(23, Math.min(77, x));
    const floorDepth = (1 - Math.abs(left - 50) / 34) * 12;
    avatar.style.left = left + '%';
    avatar.style.top = Math.max(76 - floorDepth, Math.min(76 + floorDepth, y)) + '%';
  };
  avatar.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: avatar.offsetLeft, top: avatar.offsetTop };
    avatar.setPointerCapture(event.pointerId);
  });
  avatar.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 4) moved = true;
    if (moved) move((drag.left + dx) / house.clientWidth * 100, (drag.top + dy) / house.clientHeight * 100);
  });
  avatar.addEventListener('lostpointercapture', () => { drag = undefined; });
  avatar.addEventListener('click', () => {
    if (!moved) animate(avatar, 'wave');
  });
  avatar.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      animate(avatar, 'wave');
      return;
    }
    const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[event.key];
    if (!step) return;
    event.preventDefault();
    move(avatar.offsetLeft / house.clientWidth * 100 + step[0],
      avatar.offsetTop / house.clientHeight * 100 + step[1]);
  });
}

function activateCompanion(saved) {
  activeCompanionName = saved?.name ?? '';
  companion = { ...(saved ?? defaultCompanion) };
  skinPhoto = companion.skinPhoto || '';
  backgroundPhoto = companion.photo || '';
  if (companion.color === 'custom') colors.custom = companion.skin || '#fffdf5';
  else delete colors.custom;
  accessoryPositions.clear();
  renderCompanion();
}

for (const id of ['house-companion-save', 'ar-companion-save']) {
  get(id).addEventListener('change', (event) => {
    const saved = companionArchive.find(({ name }) => name === event.target.value);
    if (!saved) return;
    activateCompanion(saved);
    try {
      localStorage.setItem(archiveKey, JSON.stringify({ entries: companionArchive, active: activeCompanionName }));
    } catch {
      // Switching still works for the current session.
    }
  });
}

for (const button of document.querySelectorAll('[data-delete-companion]')) {
  button.addEventListener('click', () => {
    if (!activeCompanionName || !confirm('删除「' + activeCompanionName + '」的存档？')) return;
    const entries = companionArchive.filter(({ name }) => name !== activeCompanionName);
    const next = entries[0];
    try {
      localStorage.setItem(archiveKey, JSON.stringify({ entries, active: next?.name ?? '' }));
    } catch {
      alert('删除未保存，请检查浏览器存储权限。');
      return;
    }
    companionArchive = entries;
    activateCompanion(next);
  });
}

function animate(element, motion) {
  element.classList.remove('wave', 'walk', 'rest', 'dance');
  void element.offsetWidth;
  element.classList.add(motion);
}

function stopCamera() {
  cameraRequest++;
  cameraStream?.getTracks().forEach((track) => track.stop());
  cameraStream = undefined;
  camera.srcObject = null;
  camera.hidden = true;
  get('stage-mode').textContent = '互动预览';
  arCameraMode.setAttribute('aria-pressed', 'false');
  stopArWalking();
  positionArAvatar(avatarPosition.x, avatarPosition.y);
}

async function toggleArCamera() {
  if (cameraStream || camera.dataset.pending) {
    delete camera.dataset.pending;
    stopCamera();
    cameraStatus.textContent = '相机已关闭，可以继续预览。';
    return;
  }
  const request = ++cameraRequest;
  camera.dataset.pending = 'true';
  cameraStatus.textContent = '正在等待相机权限…';
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('当前地址无法访问相机，请使用 HTTPS 或 localhost。');
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false
    });
    if (request !== cameraRequest) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    cameraStream = stream;
    camera.srcObject = stream;
    camera.hidden = false;
    get('stage-mode').textContent = '相机预览';
    arCameraMode.setAttribute('aria-pressed', 'true');
    cameraStatus.textContent = '点按伙伴打招呼。';
  } catch (error) {
    if (request === cameraRequest) {
      stopCamera();
      cameraStatus.textContent = navigator.mediaDevices?.getUserMedia
        ? '相机无法打开，请检查浏览器权限和设备连接。'
        : error.message;
      delete camera.dataset.pending;
    }
  } finally {
    if (request === cameraRequest) delete camera.dataset.pending;
  }
}
arCameraMode.addEventListener('click', toggleArCamera);

function stopPhotoCamera() {
  photoVideo.srcObject?.getTracks().forEach((track) => track.stop());
  photoVideo.srcObject = null;
  photoVideo.hidden = true;
  updateSkinGuide();
  photoShutter.disabled = true;
}

function closePhotoDialog() {
  photoSession++;
  skinCapture.hidden = true;
  stopPhotoCamera();
  photoDialog.close();
}

async function openPhotoDialog(purpose) {
  photoPurpose = purpose;
  skinCapture.hidden = true;
  photoShutter.textContent = purpose === 'skin' ? '拍照' : '拍照并使用';
  skinZoom.value = '1';
  skinPan = { x: 0, y: 0 };
  photoDialog.dataset.purpose = purpose;
  updateSkinGuide();
  get('background-camera-title').textContent = purpose === 'skin' ? '拍一张皮肤照片' : '拍一张背景照片';
  photoDialog.showModal();
  const session = ++photoSession;
  photoStatus.textContent = '正在等待相机权限…';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } }, audio: false
    });
    if (session !== photoSession) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    photoVideo.srcObject = stream;
    await photoVideo.play();
    if (session !== photoSession) return;
    photoVideo.hidden = false;
    updateSkinGuide();
    photoShutter.disabled = false;
    photoStatus.textContent = purpose === 'skin' ? '拍完后可以移动和缩放照片。' : '取好景后，点「拍照并使用」。';
  } catch {
    if (session !== photoSession) return;
    stopPhotoCamera();
    photoStatus.textContent = '相机暂时无法打开，也可以用「选择照片」。';
  }
}
get('background-camera-open').addEventListener('click', () => openPhotoDialog('background'));
get('skin-camera-open').addEventListener('click', () => openPhotoDialog('skin'));
get('background-camera-close').addEventListener('click', closePhotoDialog);
photoDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  closePhotoDialog();
});

function useBackgroundPhoto(source, width, height) {
  if (photoPurpose === 'skin') {
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 463;
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const ratio = skinRatio;
    const zoom = source === skinCapture ? Number(skinZoom.value) : 1;
    const videoScale = source === skinCapture ? skinCaptureScale() * zoom : 0;
    const cropWidth = Math.min(width, height * ratio) / zoom;
    const cropHeight = Math.min(height, width / ratio) / zoom;
    const offsetX = videoScale ? skinPan.x / videoScale : 0;
    const offsetY = videoScale ? skinPan.y / videoScale : 0;
    context.drawImage(source, (width - cropWidth) / 2 - offsetX, (height - cropHeight) / 2 - offsetY,
      cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
    const photo = canvas.toDataURL('image/jpeg', 0.85);
    if (!isBackgroundPhoto(photo)) throw new Error('Invalid skin photo');
    skinPhoto = photo;
    colors.custom = '#fffdf5';
    form.elements.color.value = 'custom';
    updatePreview();
    get('custom-skin-option').scrollIntoView({block: 'nearest', inline: 'nearest'});
    get('save-status').textContent = '照片已裁剪并用作皮肤。点击「保存伙伴」即可保留。';
    closePhotoDialog();
    return;
  }
  const size = Math.min(1, 960 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * size));
  canvas.height = Math.max(1, Math.round(height * size));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  const photo = canvas.toDataURL('image/jpeg', 0.82);
  if (!isBackgroundPhoto(photo)) throw new Error('Invalid background photo');
  backgroundPhoto = photo;
  form.elements.background.value = 'photo';
  updatePreview();
  get('save-status').textContent = '照片已设为背景。点击「保存伙伴」即可保留。';
  closePhotoDialog();
}

photoShutter.addEventListener('click', () => {
  if (skinCapture.hidden && !photoVideo.videoWidth) return;
  try {
    if (photoPurpose === 'skin' && skinCapture.hidden) {
      skinCapture.width = photoVideo.videoWidth;
      skinCapture.height = photoVideo.videoHeight;
      const context = skinCapture.getContext('2d');
      context.translate(skinCapture.width, 0);
      context.scale(-1, 1);
      context.drawImage(photoVideo, 0, 0);
      skinCapture.hidden = false;
      stopPhotoCamera();
      photoShutter.disabled = false;
      photoShutter.textContent = '确认并使用';
      photoStatus.textContent = '拖动或缩放照片，对准虚线后确认。';
      return;
    }
    if (photoPurpose === 'skin') useBackgroundPhoto(skinCapture, skinCapture.width, skinCapture.height);
    else useBackgroundPhoto(photoVideo, photoVideo.videoWidth, photoVideo.videoHeight);
  } catch {
    photoStatus.textContent = '这张照片未能保存，请再拍一次。';
  }
});

get('background-photo-choose').addEventListener('click', () => photoFile.click());
photoFile.addEventListener('change', async () => {
  const file = photoFile.files[0];
  photoFile.value = '';
  if (!file || !photoDialog.open) return;
  const session = photoSession;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (session === photoSession && photoDialog.open) {
      useBackgroundPhoto(image, image.naturalWidth, image.naturalHeight);
    }
  } catch {
    if (session === photoSession) photoStatus.textContent = '无法读取这张照片，请试试 JPG 或 PNG。';
  } finally {
    URL.revokeObjectURL(url);
  }
});

const arAvatarButton = get('avatar-button');
const arPreview = get('stage');
let avatarPosition = { x: 0, y: 0 };
let avatarDepth = 1;
try {
  const savedDepth = Number(localStorage.getItem('linban-ar-avatar-size'));
  if (savedDepth >= .55 && savedDepth <= 1.35) avatarDepth = savedDepth;
} catch {
  // The current session can still resize the avatar.
}
let avatarDrag;
let avatarDragged = false;

function positionArAvatar(x, y) {
  if (!arPreview.clientWidth || !arPreview.clientHeight) return;
  const clamp = (value, lower, upper) => Math.max(lower, Math.min(value, upper));
  const left = arAvatarButton.offsetLeft;
  const top = arAvatarButton.offsetTop;
  const extraWidth = (avatarDepth - 1) * arAvatarButton.offsetWidth / 2;
  const extraHeight = (avatarDepth - 1) * arAvatarButton.offsetHeight / 2;
  avatarPosition = {
    x: clamp(x, extraWidth - left, arPreview.clientWidth - left - arAvatarButton.offsetWidth - extraWidth),
    y: clamp(y, extraHeight - top, arPreview.clientHeight - top - arAvatarButton.offsetHeight - extraHeight)
  };
  arAvatarButton.style.scale = avatarDepth;
  arAvatarButton.style.translate = avatarPosition.x + 'px ' + avatarPosition.y + 'px';
}
new ResizeObserver(() => positionArAvatar(avatarPosition.x, avatarPosition.y)).observe(arPreview);

let joystickPointer;
let walkFrame = 0;
let lastWalkTime;
let walkDirection = { x: 0, y: 0 };

function stopArWalking() {
  cancelAnimationFrame(walkFrame);
  walkFrame = 0;
  lastWalkTime = undefined;
  joystickPointer = undefined;
  walkDirection = { x: 0, y: 0 };
  arJoystick.style.removeProperty('--stick-x');
  arJoystick.style.removeProperty('--stick-y');
  arAvatarButton.classList.remove('is-ar-walking');
}

function moveArWalker(x, y, step) {
  positionArAvatar(avatarPosition.x + x * step, avatarPosition.y + y * step);
}

function stepArWalk(time) {
  const step = Math.min(32, time - (lastWalkTime ?? time)) * 0.14;
  lastWalkTime = time;
  moveArWalker(walkDirection.x, walkDirection.y, step);
  walkFrame = requestAnimationFrame(stepArWalk);
}

function steerArJoystick(event) {
  const rect = arJoystick.getBoundingClientRect();
  const radius = rect.width * 0.28;
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  const distance = Math.hypot(x, y);
  const divisor = Math.max(radius, distance);
  walkDirection = distance > 4 ? { x: x / divisor, y: y / divisor } : { x: 0, y: 0 };
  arJoystick.style.setProperty('--stick-x', walkDirection.x * radius + 'px');
  arJoystick.style.setProperty('--stick-y', walkDirection.y * radius + 'px');
  const walking = Boolean(walkDirection.x || walkDirection.y);
  arAvatarButton.classList.toggle('is-ar-walking', walking);
  if (walking && !walkFrame) walkFrame = requestAnimationFrame(stepArWalk);
}

arJoystick.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  joystickPointer = event.pointerId;
  arJoystick.setPointerCapture(event.pointerId);
  steerArJoystick(event);
});
arJoystick.addEventListener('pointermove', (event) => {
  if (joystickPointer === event.pointerId) steerArJoystick(event);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  arJoystick.addEventListener(type, (event) => {
    if (joystickPointer === event.pointerId) stopArWalking();
  });
}

arZoomControls.addEventListener('click', (event) => {
  const button = event.target.closest('[data-ar-zoom]');
  if (!button) return;
  avatarDepth = Math.max(0.55, Math.min(1.35, avatarDepth + Number(button.dataset.arZoom)));
  try {
    localStorage.setItem('linban-ar-avatar-size', String(avatarDepth));
  } catch {
    // Keep the selected size for this session.
  }
  positionArAvatar(avatarPosition.x, avatarPosition.y);
});

const joystickKeys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
arJoystick.addEventListener('keydown', (event) => {
  const direction = joystickKeys[event.key];
  if (!direction) return;
  event.preventDefault();
  const [x, y] = direction;
  arAvatarButton.classList.add('is-ar-walking');
  moveArWalker(x, y, 12);
});
arJoystick.addEventListener('keyup', (event) => {
  if (joystickKeys[event.key] && joystickPointer === undefined) stopArWalking();
});
arJoystick.addEventListener('blur', () => {
  if (joystickPointer === undefined) stopArWalking();
});

arAvatarButton.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  avatarDragged = false;
  avatarDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: avatarPosition };
  arAvatarButton.setPointerCapture(event.pointerId);
});
arAvatarButton.addEventListener('pointermove', (event) => {
  if (avatarDrag?.id !== event.pointerId) return;
  const x = event.clientX - avatarDrag.x;
  const y = event.clientY - avatarDrag.y;
  if (Math.hypot(x, y) > 4) avatarDragged = true;
  if (avatarDragged) positionArAvatar(avatarDrag.start.x + x, avatarDrag.start.y + y);
});
arAvatarButton.addEventListener('lostpointercapture', () => { avatarDrag = undefined; });
arAvatarButton.addEventListener('click', (event) => {
  if (event.detail && avatarDragged) return;
  arSceneIndex = (arSceneIndex + 1) % arScenes.length;
  const scene = arScenes[arSceneIndex];
  const avatar = arAvatarButton.querySelector('.avatar');
  avatar.classList.toggle('is-seated', scene === 'rest');
  avatar.classList.toggle('is-sleeping', scene === 'sleep');
  arAvatarButton.querySelector('.scene-burst-video')?.remove();
  arAvatarButton.classList.remove('is-bursting');
  if (scene === 'burst') {
    avatar.classList.remove('wave', 'walk', 'rest', 'dance');
    if (typeof sceneBurstSource !== 'undefined') playBurst(arAvatarButton);
    else {
      const source = document.querySelector('script[src="scene-burst-source.js"]');
      source?.addEventListener('load', () => {
        if (arScenes[arSceneIndex] === 'burst' && !get('ar').hidden &&
            !arAvatarButton.querySelector('.scene-burst-video')) playBurst(arAvatarButton);
      }, { once: true });
    }
  } else animate(avatar, scenes[scene].motion);
});

form.addEventListener('input', () => {
  get('save-status').textContent = '';
  nickname.setCustomValidity('');
  updatePreview();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = nickname.value.trim();
  if (!name) {
    nickname.setCustomValidity('请输入伙伴名字。');
    nickname.reportValidity();
    return;
  }
  const existing = companionArchive.findIndex((entry) => entry.name === name);
  if (existing === -1 && companionArchive.length >= 6) {
    get('save-status').textContent = '六个存档已满。使用已有存档的名字可以更新该存档。';
    return;
  }
  const saved = {
    name,
    color: form.elements.color.value,
    expression: form.elements.expression.value,
    expressionDrawing,
    background: form.elements.background.value,
    skin: colors.custom,
    outfit: form.elements.outfit.value,
    accessory: form.elements.accessory.value,
    accessoryPosition: accessoryPositions.get(form.elements.accessory.value) ?? null,
    skinPhoto,
    photo: backgroundPhoto
  };
  const entries = [...companionArchive];
  if (existing === -1) entries.push(saved);
  else entries[existing] = saved;
  try {
    localStorage.setItem(archiveKey, JSON.stringify({ entries, active: name }));
    companionArchive = entries;
    activeCompanionName = name;
    companion = { ...saved };
    renderCompanion();
    get('save-status').textContent = '已保存「' + name + '」 · ' + entries.length + '/6';
  } catch {
    get('save-status').textContent = '无法保存存档，请检查浏览器存储空间。';
  }
});

const scenes = {
  commute: { motion: 'wave', caption: '挥挥手，陪你走一段。' },
  walk: { motion: 'walk', caption: '走慢一点也可以。' },
  rest: { motion: 'rest', caption: '歇一会儿，呼吸慢一点。' },
  sleep: { motion: 'rest', caption: '盖好被子，晚安。' },
  dance: { motion: 'dance', caption: '踮踮脚，转个圈。' },
  burst: { caption: '砰！' }
};
const sceneButtons = [...document.querySelectorAll('[data-scene]')];
const arScenes = sceneButtons.map((button) => button.dataset.scene).filter((scene) => scenes[scene]);
let arSceneIndex = -1;
let currentScene = 'commute';

function playScene() {
  const scene = scenes[currentScene];
  get('scene-caption').textContent = scene.caption;
  const avatar = get('character-avatar');
  avatar.classList.remove('greeting-wave');
  const preview = get('character-preview');
  preview.querySelector('.scene-burst-video')?.remove();
  preview.classList.toggle('is-seated', currentScene === 'rest');
  preview.classList.toggle('is-sleeping', currentScene === 'sleep');
  preview.classList.remove('is-bursting');
  if (scene.motion) {
    animate(avatar, scene.motion);
  } else {
    avatar.classList.remove('wave', 'walk', 'rest', 'dance');
    playBurst(preview);
  }
}

function playBurst(preview) {
    const video = document.createElement('video');
    const effect = document.createElement('canvas');
    effect.className = 'scene-burst-video';
    if (preview === arAvatarButton) {
      effect.style.cssText = 'position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);width:285%;max-width:none;height:auto;pointer-events:none;z-index:-1';
    }
    effect.setAttribute('aria-hidden', 'true');
    const context = effect.getContext('2d', { willReadFrequently: true });
    video.src = sceneBurstSource;
    video.muted = true;
    video.playsInline = true;
    const finish = () => {
      video.pause();
      if (!effect.isConnected) return;
      effect.remove();
      preview.classList.remove('is-bursting');
    };
    function drawEffect() {
      if (!effect.isConnected || video.ended || video.currentTime >= 2.6) {
        finish();
        return;
      }
      if (video.readyState >= 2) {
        context.drawImage(video, crop.x * video.videoWidth, crop.y * video.videoHeight,
          crop.width * video.videoWidth, crop.height * video.videoHeight,
          0, 0, effect.width, effect.height);
        const frame = context.getImageData(0, 0, effect.width, effect.height);
        for (let i = 0; i < frame.data.length; i += 4) {
          const red = frame.data[i];
          const green = frame.data[i + 1];
          const blue = frame.data[i + 2];
          const excess = green - Math.max(red, blue);
          if (excess > 12) {
            frame.data[i + 3] = 255 * Math.max(0, 1 - (excess - 12) / 36);
            frame.data[i + 1] = Math.max(red, blue);
          }
          const row = Math.floor(i / 4 / effect.width);
          const edge = Math.min(1, (effect.height - 1 - row) / (effect.height * .09));
          frame.data[i + 3] *= Math.max(0, edge);
        }
        context.putImageData(frame, 0, 0);
      }
      requestAnimationFrame(drawEffect);
    }
    video.addEventListener('ended', finish, { once: true });
    video.addEventListener('error', finish, { once: true });
    // The source is a screen recording. Crop to the effect above the ground.
    const crop = { x: .16, y: .294, width: .68, height: .215 };
    preview.prepend(effect);
    preview.classList.add('is-bursting');
    video.play().then(() => {
      effect.width = Math.max(1, Math.round(video.videoWidth * crop.width));
      effect.height = Math.max(1, Math.round(video.videoHeight * crop.height));
      drawEffect();
    }).catch(finish);
}

sceneButtons.forEach((button) => button.addEventListener('click', () => {
  currentScene = button.dataset.scene;
  sceneButtons.forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
  playScene();
}));

function route() {
  siteMenu.open = false;
  const galleryRequested = location.hash === '#gallery';
  const destination = location.hash.startsWith('#puzzle=') ? '#entry'
    : galleryRequested ? '#home' : (location.hash === '#scene' ? '#character' : location.hash);
  const page = pages.find((entry) => '#' + entry.id === destination) ?? get(destination ? 'home' : 'entry');
  document.body.classList.toggle('cover-active', page.id === 'home');
  pages.forEach((entry) => { entry.hidden = entry !== page; });
  if (page.id !== 'ar') stopArWalking();
  links.forEach((link) => {
    if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (page.id !== 'ar' && (cameraStream || camera.dataset.pending)) {
    delete camera.dataset.pending;
    stopCamera();
    cameraStatus.textContent = '相机已关闭，可以继续预览。';
  }
  if (page.id !== 'character' && photoDialog.open) closePhotoDialog();
  if (page.id !== 'character') {
    get('character-greeting').textContent = '';
    get('character-avatar').classList.remove('greeting-wave');
  }
  if (galleryRequested) get('gallery').focus();
}

get('character-avatar').addEventListener('click', (event) => {
  get('character-greeting').textContent = 'hi～';
  const avatar = event.currentTarget;
  if (avatar.matches('.walk, .dance') || get('character-preview').matches('.is-seated, .is-sleeping')) return;
  avatar.classList.remove('greeting-wave');
  void avatar.offsetWidth;
  avatar.classList.add('greeting-wave');
});

get('character-avatar').addEventListener('animationend', (event) => {
  if (event.animationName === 'paper-hand-wave') event.currentTarget.classList.remove('greeting-wave');
});

renderCompanion();
const entryArt = document.querySelector('.entry-art');
const entryBoard = entryArt.querySelector('.entry-board');
const entryCaption = get('entry-caption');
const entryCaptionReply = get('entry-caption-reply');
const entryFinale = get('entry-finale');
const entryCustomForm = get('entry-custom-form');
const entryCustomPhoto = get('entry-custom-photo');
const entryCustomThumbnail = get('entry-custom-thumbnail');
const entryCustomStatus = get('entry-custom-status');
const entryDraftKey = 'entry-puzzle-draft';
const shareFragment = '#puzzle=';
const initialShare = location.hash.startsWith(shareFragment) ? location.hash : '';
let entryDraft = {};
try {
  if (initialShare) {
    const shared = JSON.parse(decodeURIComponent(initialShare.slice(shareFragment.length)));
    for (const key of ['first', 'second', 'third']) {
      if (typeof shared[key] === 'string') entryDraft[key] = shared[key].slice(0, 28);
    }
    if (typeof shared.image === 'string' && isBackgroundPhoto(shared.image)) entryDraft.image = shared.image;
  } else {
    entryDraft = JSON.parse(sessionStorage.getItem(entryDraftKey) || '{}') ?? {};
  }
} catch {
  // The default puzzle remains available if session storage is unavailable.
}
const captionInputs = [
  [entryCaption, entryCustomForm.elements.first],
  [entryCaptionReply, entryCustomForm.elements.second],
  [entryFinale, entryCustomForm.elements.third]
];
for (const [caption, input] of captionInputs) {
  input.value = entryDraft[input.name] || caption.textContent;
  caption.textContent = input.value;
}
let entryCustomImage = entryDraft.image || '';
function showEntryDraftImage() {
  entryCustomThumbnail.hidden = !entryCustomImage;
  if (entryCustomImage) {
    entryCustomThumbnail.src = entryCustomImage;
    entryBoard.style.setProperty('--entry-final-photo', 'url("' + entryCustomImage + '")');
  }
}
showEntryDraftImage();
function loadEntryPhoto(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
}

function encodeEntryPhoto(image, maxSide, quality) {
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

entryCustomPhoto.addEventListener('change', async () => {
  const file = entryCustomPhoto.files[0];
  if (!file) return;
  const previewButton = entryCustomForm.querySelector('button[type="submit"]');
  const shareButton = get('entry-share-button');
  const objectURL = URL.createObjectURL(file);
  previewButton.disabled = true;
  shareButton.disabled = true;
  get('entry-share-result').hidden = true;
  entryCustomStatus.textContent = '';
  try {
    const image = await loadEntryPhoto(objectURL);
    entryCustomImage = encodeEntryPhoto(image, 1100, .85);
    entryDraft.shareImage = encodeEntryPhoto(image, 320, .6);
    showEntryDraftImage();
  } catch {
    entryCustomStatus.textContent = '这张照片读不到，请换一张。';
  } finally {
    URL.revokeObjectURL(objectURL);
    previewButton.disabled = false;
    shareButton.disabled = false;
  }
});
function readEntryDraft() {
  const draft = { image: entryCustomImage };
  for (const [, input] of captionInputs) {
    draft[input.name] = input.value.trim();
    if (!draft[input.name]) {
      entryCustomStatus.textContent = '请把三句字幕填完整。';
      input.focus();
      return null;
    }
  }
  return draft;
}
get('entry-share-button').addEventListener('click', async () => {
  const draft = readEntryDraft();
  if (!draft) return;
  if (!draft.image) {
    entryCustomStatus.textContent = '请先选择拼完后要显示的照片。';
    entryCustomPhoto.focus();
    return;
  }
  const url = new URL(location.href);
  url.hash = shareFragment + encodeURIComponent(JSON.stringify({
    ...draft, image: entryDraft.shareImage || draft.image
  }));
  shareInput.value = url.href;
  shareResult.hidden = false;
  copyButton.hidden = url.protocol === 'file:';
  if (copyButton.hidden) {
    entryCustomStatus.textContent = '这是本地预览链接。网站部署后，请从在线页面重新生成链接再发给别人。';
    return;
  }
  copyPuzzleLink(false);
});
const shareInput = get('entry-share-url');
const shareResult = get('entry-share-result');
const copyButton = document.createElement('button');
copyButton.type = 'button';
copyButton.className = 'primary';
copyButton.textContent = '复制专属链接';
copyButton.hidden = true;
shareResult.after(copyButton);
shareInput.style.cssText = 'width:100%;min-width:0;user-select:text;-webkit-user-select:text;-webkit-touch-callout:default';
function selectPuzzleLink() {
  shareInput.focus();
  shareInput.select();
  shareInput.setSelectionRange(0, shareInput.value.length);
}
shareInput.addEventListener('click', selectPuzzleLink);
entryCustomForm.addEventListener('input', () => {
  shareResult.hidden = copyButton.hidden = true;
  entryCustomStatus.textContent = '';
});
copyButton.addEventListener('click', () => copyPuzzleLink(true));
async function copyPuzzleLink(retry) {
  const link = shareInput.value;
  entryCustomStatus.textContent = '链接已生成，可点下方按钮复制。';
  function legacyCopy() {
    try {
      selectPuzzleLink();
      return document.execCommand('copy');
    } catch { return false; }
  }
  let copied = retry && legacyCopy();
  if (!copied) {
    try {
      await navigator.clipboard.writeText(link);
      copied = true;
    } catch {
      if (shareResult.hidden || link !== shareInput.value) return;
      copied = legacyCopy();
    }
  }
  if (shareResult.hidden || link !== shareInput.value) return;
  if (!copied) selectPuzzleLink();
  entryCustomStatus.textContent = copied ? '专属链接已复制。' : '链接已选中，请长按选择「复制」，或按 Ctrl+C / ⌘C。';
}
entryCustomForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const draft = readEntryDraft();
  if (!draft) return;
  try {
    sessionStorage.setItem(entryDraftKey, JSON.stringify(draft));
  } catch {
    entryCustomStatus.textContent = '当前浏览器无法暂存预览，请允许网站使用浏览器存储。';
    return;
  }
  history.replaceState(history.state, '', '#entry');
  location.reload();
});
for (const caption of [entryCaption, entryCaptionReply, entryFinale]) {
  const revealDelay = caption === entryFinale ? 5200 : 0;
  const captionText = caption.textContent;
  caption.setAttribute('aria-label', captionText);
  caption.replaceChildren(...Array.from(captionText, (character, index) => {
    const letter = document.createElement('span');
    letter.textContent = character;
    letter.setAttribute('aria-hidden', 'true');
    letter.style.setProperty('--letter-delay', revealDelay + index * 160 + 'ms');
    letter.style.fontSize = (0.68 + Math.random() * 0.77).toFixed(2) + 'em';
    letter.style.setProperty('--float-delay', revealDelay + index * 160 + Math.random() * 550 + 'ms');
    letter.style.setProperty('--float-duration', (1.9 + Math.random() * 2.1).toFixed(2) + 's');
    letter.style.setProperty('--float-tilt', ((Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 5)).toFixed(1) + 'deg');
    letter.style.setProperty('--float-lift', (-2 - Math.random() * 4).toFixed(1) + 'px');
    return letter;
  }));
}
for (const piece of entryArt.querySelectorAll('.entry-loose-piece')) {
  let drag;
  let moved = false;
  let restoring = false;
  async function restorePiece() {
    if (restoring) return;
    restoring = true;
    if (!reducedMotion.matches) {
      const style = getComputedStyle(piece);
      const settle = piece.animate([
        { left: style.left, top: style.top, transform: style.transform, translate: style.translate },
        { left: '50%', top: '49.5%', transform: 'translate(-50%, -50%) rotate(90deg)', translate: '0 0' }
      ], { duration: 850, easing: 'cubic-bezier(.25, .65, .3, 1)', fill: 'forwards' });
      await settle.finished;
      piece.hidden = true;
      settle.cancel();
    }
    entryArt.querySelector('[data-hole="' + piece.dataset.piece + '"]').remove();
    piece.hidden = true;
    const remaining = entryArt.querySelectorAll('.entry-loose-piece:not([hidden])').length;
    entryCaption.hidden = false;
    entryCaption.classList.toggle('is-visible', remaining === 2);
    if (remaining === 1) {
      entryCaptionReply.hidden = false;
      entryCaptionReply.classList.add('is-visible');
    }
    if (remaining === 0) {
      entryCaptionReply.classList.remove('is-visible');
      entryArt.classList.add('is-complete');
      entryFinale.hidden = false;
      entryFinale.classList.add('is-visible');
    }
    document.querySelector('.entry-link a').focus({ preventScroll: true });
  }
  piece.addEventListener('pointerdown', (event) => {
    if (restoring || event.button !== 0) return;
    moved = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    piece.setPointerCapture(event.pointerId);
  });
  piece.addEventListener('pointermove', (event) => {
    if (restoring || drag?.id !== event.pointerId) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (!moved && Math.hypot(x, y) > 5) {
      moved = true;
      if (entryArt.querySelectorAll('.entry-loose-piece:not([hidden])').length === 2) {
        entryCaption.classList.remove('is-visible');
      }
    }
    if (moved) piece.style.translate = x + 'px ' + y + 'px';
  });
  piece.addEventListener('pointerup', (event) => {
    if (!moved) return;
    const box = entryBoard.getBoundingClientRect();
    if (event.clientX >= box.left && event.clientX <= box.right &&
        event.clientY >= box.top && event.clientY <= box.bottom) restorePiece();
  });
  piece.addEventListener('lostpointercapture', () => {
    drag = undefined;
    piece.style.translate = '';
  });
  piece.addEventListener('click', (event) => {
    if (!piece.hidden && (!moved || event.detail === 0)) restorePiece();
  });
}
if (['#home', '#gallery'].includes(location.hash) &&
    performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  history.replaceState(history.state, '', '#entry');
}
route();
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith(shareFragment) && location.hash !== initialShare) location.reload();
  else route();
});
window.addEventListener('pagehide', () => {
  if (photoDialog.open) closePhotoDialog();
  delete camera.dataset.pending;
  stopCamera();
  cameraStatus.textContent = '';
});

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function setupCarousel(track, arrow) {
  let drag;
  let dragged = false;

  arrow.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    drag = { id: event.pointerId, x: event.clientX, scroll: track.scrollLeft };
    arrow.setPointerCapture(event.pointerId);
  });
  arrow.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const distance = drag.x - event.clientX;
    if (Math.abs(distance) > 4) dragged = true;
    if (dragged) track.scrollLeft = drag.scroll + distance;
  });
  arrow.addEventListener('lostpointercapture', () => { drag = undefined; });
  arrow.addEventListener('click', (event) => {
    if (event.detail && dragged) return;
    const end = track.scrollWidth - track.clientWidth;
    const left = track.scrollLeft >= end - 2 ? 0 : track.scrollLeft + track.clientWidth;
    track.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
}

setupCarousel(get('expression-options'), get('expression-arrow'));
const categoryLayout = matchMedia('(orientation: portrait)');
function updateCategoryLayout() {
  for (const category of document.querySelectorAll('.character-setting')) {
    if (categoryLayout.matches) category.setAttribute('name', 'portrait-category');
    else category.removeAttribute('name');
  }
}
categoryLayout.addEventListener('change', updateCategoryLayout);
updateCategoryLayout();
setupCarousel(get('outfit-options'), get('outfit-arrow'));
setupCarousel(get('accessory-options'), get('accessory-arrow'));

const houseCatalog = [
  ['卧室', [
    ['gingham-bed', '格纹床', [126, 501, 580, 934], 27, 'polygon(0 24%, 39% 9%, 44% 0, 49% 25%, 82% 47%, 100% 61%, 97% 89%, 56% 100%, 0 70%)'],
    ['bedside', '床头柜', [111, 823, 281, 1046], 12],
    ['standing-lamp', '落地灯', [103, 72, 224, 420], 9]
  ]],
  ['厨房', [
    ['fridge', '冰箱', [241, 63, 444, 450], 14],
    ['microwave', '微波炉', [109, 410, 282, 571], 12],
    ['kitchen-counter', '厨房料理台', [404, 221, 838, 680], 24, 'polygon(0 50%, 29% 20%, 58% 12%, 65% 0, 77% 0, 80% 16%, 100% 27%, 100% 74%, 25% 100%, 0 88%)'],
    ['bread-rack', '面包架', [513, 842, 804, 1217], 16, 'polygon(0 20%, 15% 0, 33% 0, 55% 21%, 97% 30%, 100% 100%, 0 100%)'],
    ['low-table', '矮餐桌', [582, 1200, 898, 1487], 22, 'polygon(0 28%, 35% 0, 49% 10%, 100% 49%, 100% 86%, 65% 100%, 0 63%)'],
    ['drink-cooler', '饮料柜', [930, 1147, 1166, 1633], 14]
  ]],
  ['卫浴', [
    ['bath', '浴缸', [936, 61, 1202, 294], 20, 'polygon(0 0, 100% 0, 100% 90%, 75% 100%, 40% 83%, 0 65%)'],
    ['vanity', '洗手台', [677, 581, 934, 952], 17, 'polygon(0 28%, 21% 0, 47% 0, 54% 25%, 100% 41%, 100% 100%, 0 100%)'],
    ['toilet', '马桶', [968, 680, 1163, 960], 14],
    ['tissue-holder', '纸巾盒', [1106, 588, 1193, 720], 7],
    ['washer', '洗衣机', [416, 1376, 630, 1678], 15, 'polygon(0 20%, 49% 0, 100% 17%, 100% 100%, 0 100%)']
  ]],
  ['书房', [
    ['desk', '书桌和椅子', [106, 956, 512, 1457], 24, 'polygon(0 45%, 44% 26%, 56% 0, 77% 0, 82% 27%, 100% 35%, 100% 79%, 62% 100%, 0 100%)']
  ]],
  ['收纳', [
    ['wall-storage', '挂墙收纳', [500, 82, 658, 296], 11],
    ['drawers', '双层抽屉柜', [749, 81, 924, 299], 13],
    ['wardrobe', '衣物收纳柜', [891, 244, 1089, 700], 12, 'polygon(0 13%, 37% 0, 59% 0, 70% 8%, 100% 17%, 100% 100%, 0 100%)']
  ]],
  ['宠物用品', [
    ['litter-box', '猫砂盆', [854, 982, 1059, 1148], 15],
    ['feeder', '宠物喂食器', [214, 1455, 390, 1666], 11],
    ['pet-house', '宠物小窝', [705, 1513, 869, 1669], 12]
  ]]
];

const houseCatalogMenu = get('house-furniture-catalog');
const houseLayout = houseCatalogMenu.closest('#house').querySelector('.house-layout');
function addHouseFurnitureChoice(furniture, id, name, category) {
  const choice = document.createElement('button');
  choice.type = 'button';
  choice.className = 'secondary';
  choice.dataset.houseFurniture = id;
  choice.dataset.category = category;
  const image = document.createElement('span');
  image.className = furniture.className + ' house-option-icon';
  image.style.cssText = furniture.style.cssText;
  image.setAttribute('aria-hidden', 'true');
  choice.append(image, name);
  houseCatalogMenu.append(choice);
}
for (const [id, name] of [['bed', '花朵床'], ['window', '格纹窗'], ['rug', '圆地毯']]) {
  addHouseFurnitureChoice(houseLayout.querySelector('.house-' + id), id, name, id);
}
const houseRugs = [
  ['floral', '米白花朵地毯'], ['rocket', '蓝色火箭地毯'], ['gingham', '薄荷格纹地毯'],
  ['star', '暖橙星星地毯'], ['rabbit', '兔兔拼花地毯'], ['peach', '暖棕花纹地毯']
];
for (const [rug, name] of houseRugs) {
  const id = 'rug-' + rug;
  const furniture = document.createElement('button');
  furniture.type = 'button';
  furniture.className = 'house-furniture house-extra-rug house-' + id;
  furniture.hidden = true;
  furniture.setAttribute('aria-label', '移动' + name);
  furniture.style.setProperty('--rug-image', 'url("house-' + id + '.png")');
  houseLayout.querySelector('.house-rug').before(furniture);
  addHouseFurnitureChoice(furniture, id, name, 'rug');
}
const houseNewFurniture = [
  ['bed', ['薄荷格纹床', '奶黄床', '浅蓝床', '绿花床', '蜜桃床']],
  ['sofa', ['奶黄沙发', '橄榄绿沙发', '薄荷抱枕沙发', '米白木框沙发', '浅绿沙发']],
  ['window', ['云朵窗', '星星窗', '拱形花窗', '八角木窗', '暖橙格窗', '浅绿植物窗', '深木格窗', '双拱夕阳窗']]
];
const houseWindowSlopes = [.58, .57, .53, .64, .57, .62, .57, .57];
const originalHouseWindow = houseLayout.querySelector('.house-window');
originalHouseWindow.classList.add('house-wall-window');
originalHouseWindow.style.setProperty('--window-skew', '23deg');
for (const [category, names] of houseNewFurniture) {
  names.forEach((name, index) => {
    const id = category + '-extra-' + (index + 1);
    const furniture = document.createElement('button');
    furniture.type = 'button';
    furniture.className = 'house-furniture house-extra-piece house-' + id;
    furniture.hidden = true;
    furniture.setAttribute('aria-label', '移动' + name);
    furniture.style.setProperty('--piece-image', 'url("house-' + id + '.png")');
    furniture.style.setProperty('--furniture-x', category === 'window' ? '65%' : '48%');
    furniture.style.setProperty('--furniture-y', category === 'window' ? '39%' : '70%');
    furniture.style.setProperty('--furniture-width', category === 'window' ? '19%' : '24%');
    if (category === 'window') {
      furniture.classList.add('house-wall-window');
      const wallSlope = .39;
      const correction = Math.atan(wallSlope - houseWindowSlopes[index]);
      furniture.style.setProperty('--window-skew', correction + 'rad');
    }
    houseLayout.append(furniture);
    addHouseFurnitureChoice(furniture, id, name, category);
  });
}
for (const [, items] of houseCatalog) {
  for (const [id, name, [left, top, right, bottom], size, clip] of items) {
    const width = right - left;
    const height = bottom - top;
    const furniture = document.createElement('button');
    furniture.type = 'button';
    furniture.className = 'house-furniture house-catalog-item house-' + id;
    furniture.hidden = true;
    furniture.setAttribute('aria-label', '移动' + name);
    furniture.style.setProperty('--furniture-x', '54%');
    furniture.style.setProperty('--furniture-y', '74%');
    furniture.style.setProperty('--furniture-width', size + '%');
    furniture.style.aspectRatio = width + ' / ' + height;
    furniture.style.setProperty('--catalog-size', (1280 / width * 100) + '% ' + (1755 / height * 100) + '%');
    furniture.style.setProperty('--catalog-position', (left / (1280 - width) * 100) + '% ' + (top / (1755 - height) * 100) + '%');
    if (clip) furniture.style.setProperty('--catalog-clip', clip);
    houseLayout.append(furniture);
    addHouseFurnitureChoice(furniture, id, name, id === 'gingham-bed' ? 'bed' : 'decor');
  }
}
const houseCategoryButtons = [...document.querySelectorAll('[data-house-category]')];
for (const category of houseCategoryButtons) {
  category.setAttribute('aria-pressed', 'false');
  category.addEventListener('click', () => {
    const open = category.getAttribute('aria-pressed') === 'false';
    for (const button of houseCategoryButtons) button.setAttribute('aria-pressed', String(button === category && open));
    for (const choice of houseCatalogMenu.querySelectorAll('[data-house-furniture]')) {
      choice.hidden = choice.dataset.category !== category.dataset.houseCategory;
    }
    houseCatalogMenu.hidden = !open;
  });
}

const houseFurnitureChoices = [...document.querySelectorAll('[data-house-furniture]')];
const houseFurnitureActions = get('house-furniture-actions');
let selectedHouseFurniture;

function finishHouseFurniturePlacement(remove) {
  if (!selectedHouseFurniture) return;
  const { choice, furniture } = selectedHouseFurniture;
  furniture.classList.remove('is-selected');
  if (remove) furniture.hidden = true;
  choice.setAttribute('aria-pressed', 'false');
  houseFurnitureActions.hidden = true;
  selectedHouseFurniture = undefined;
  choice.focus({ preventScroll: true });
}

get('house-furniture-keep').addEventListener('click', () => finishHouseFurniturePlacement(false));
get('house-furniture-remove').addEventListener('click', () => finishHouseFurniturePlacement(true));
get('house-companion-toggle').addEventListener('click', (event) => {
  const options = get('house-companion-options');
  options.hidden = !options.hidden;
  event.currentTarget.setAttribute('aria-expanded', String(!options.hidden));
});
for (const choice of houseFurnitureChoices) {
  const furniture = houseLayout.querySelector(':scope > .house-' + choice.dataset.houseFurniture);
  choice.setAttribute('aria-pressed', 'false');
  const selectFurniture = () => {
    if (selectedHouseFurniture) {
      selectedHouseFurniture.choice.setAttribute('aria-pressed', 'false');
      selectedHouseFurniture.furniture.classList.remove('is-selected');
    }
    selectedHouseFurniture = { choice, furniture };
    choice.setAttribute('aria-pressed', 'true');
    furniture.hidden = false;
    furniture.classList.add('is-selected');
    houseFurnitureActions.hidden = false;
  };
  furniture.addEventListener('click', selectFurniture);
  choice.addEventListener('click', () => {
    selectFurniture();
    furniture.focus({ preventScroll: true });
  });
}

for (const furniture of houseLayout.querySelectorAll(':scope > .house-furniture')) {
  const room = furniture.parentElement;
  let drag;
  const move = (x, y) => {
    furniture.style.left = Math.max(19, Math.min(81, x)) + '%';
    furniture.style.top = Math.max(23, Math.min(90, y)) + '%';
    if (furniture.classList.contains('house-wall-window')) {
      const onLeftWall = x < 50;
      const facesLeftByDefault = furniture === originalHouseWindow;
      furniture.style.setProperty('--window-facing', onLeftWall === facesLeftByDefault ? '1' : '-1');
    }
  };
  furniture.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      left: furniture.offsetLeft, top: furniture.offsetTop
    };
    furniture.setPointerCapture(event.pointerId);
  });
  furniture.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return;
    move((drag.left + event.clientX - drag.x) / room.clientWidth * 100,
      (drag.top + event.clientY - drag.y) / room.clientHeight * 100);
  });
  furniture.addEventListener('lostpointercapture', () => { drag = undefined; });
  furniture.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[event.key];
    if (!step) return;
    event.preventDefault();
    move(furniture.offsetLeft / room.clientWidth * 100 + step[0],
      furniture.offsetTop / room.clientHeight * 100 + step[1]);
  });
}
for (const outfitTrack of document.querySelectorAll('.outfit-options')) {
  let outfitDrag;
  let outfitDragged = false;
  outfitTrack.addEventListener('pointerdown', (event) => {
    outfitDragged = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    outfitDrag = { id: event.pointerId, start: event.clientX, scroll: outfitTrack.scrollLeft };
  });
  outfitTrack.addEventListener('pointermove', (event) => {
    if (outfitDrag?.id !== event.pointerId || !event.buttons) return;
    const distance = event.clientX - outfitDrag.start;
    if (!outfitDragged && Math.abs(distance) < 5) return;
    outfitDragged = true;
    outfitTrack.setPointerCapture(event.pointerId);
    outfitTrack.scrollLeft = outfitDrag.scroll - distance;
  });
  outfitTrack.addEventListener('click', (event) => {
    if (outfitDragged && event.detail) event.preventDefault();
  }, true);
}
setupCarousel(get('background-options'), get('background-arrow'));

setupCarousel(get('skin-options'), get('skin-arrow'));

const coverStarGroups = [
  { className: 'cover-paper-stars', sizes: [15, 25, 12, 19, 28, 16], columns: 3, rowGap: 31 },
  { className: 'cover-paper-stars cover-paper-stars-right', sizes: [11, 19, 14, 22, 12, 17], columns: 6, rowGap: 0 },
  { className: 'cover-paper-stars cover-paper-stars-top', sizes: [12, 19, 14], columns: 3, rowGap: 0 },
  { className: 'cover-paper-stars cover-title-stars', sizes: [15, 23, 17, 20, 14], columns: 5, rowGap: 0, host: 'cover-title' },
  { className: 'cover-paper-stars cover-title-stars cover-title-stars-lower-left', sizes: [20, 15], columns: 2, rowGap: 0, host: 'cover-title' },
  { className: 'cover-paper-stars cover-title-stars cover-title-stars-lower-right', sizes: [16, 22], columns: 2, rowGap: 0, host: 'cover-title' },
  { className: 'cover-paper-stars cover-subtitle-stars', sizes: [9, 13, 10, 12], columns: 4, rowGap: 0, host: 'cover-subtitle' }
];
for (const { className, sizes, columns, rowGap, host = 'gallery' } of coverStarGroups) {
  const stars = document.createElement('span');
  stars.className = className;
  stars.setAttribute('aria-hidden', 'true');
  const filledIndex = host === 'cover-title' ? Math.floor(Math.random() * sizes.length) : -1;
  sizes.forEach((size, index) => {
    const star = document.createElement('span');
    star.textContent = index === filledIndex ? '★' : '☆';
    star.style.left = ((index % columns + Math.random() * 0.22) * 100 / columns) + '%';
    star.style.top = (Math.floor(index / columns) * rowGap + Math.random() * 7) + 'px';
    star.style.fontSize = size + 'px';
    star.style.rotate = (Math.random() * 34 - 17) + 'deg';
    stars.append(star);
  });
  get(host).append(stars);
}

