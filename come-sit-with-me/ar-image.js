async function decodeArImage(source) {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}

function drawArCover(context, source, x, y, width, height, verticalPosition = 0.5) {
  const sourceWidth = source.videoWidth ?? source.naturalWidth;
  const sourceHeight = source.videoHeight ?? source.naturalHeight;
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  context.drawImage(source, (sourceWidth - cropWidth) / 2, (sourceHeight - cropHeight) * verticalPosition,
    cropWidth, cropHeight, x, y, width, height);
}

function drawArOutfit(context, outfit, box) {
  if (!['santa', 'fortune', 'tree'].includes(outfit)) return;
  const fortune = outfit === 'fortune';
  context.save();
  context.translate(box.x, box.y);
  context.scale(box.width / 100, box.height / 100);
  const fill = (path, color) => {
    context.fillStyle = color;
    context.fill(new Path2D(path));
  };
  if (outfit === 'tree') {
    fill('M50 6 L80 28 L73 33 L92 54 L83 59 L100 86 Q100 96 77 99 H24 Q0 96 0 86 L17 59 L8 54 L27 33 L20 28 Z', '#568657');
    fill('M50 -2 L54 5 L62 6 L56 11 L58 19 L50 15 L42 19 L44 11 L38 6 L46 5 Z', '#f6ca60');
    for (const [x, y, color] of [[28,32,'#d96157'],[75,55,'#fff3d5'],[24,78,'#8dc2d6'],[76,82,'#edc35c'],[50,89,'#d96157']]) {
      context.beginPath();
      context.ellipse(x,y,3,2.5,0,0,Math.PI*2);
      context.fillStyle = color;
      context.fill();
    }
    const faceOpening = new Path2D('M50 29 A22 16.5 0 1 0 50 62 A22 16.5 0 1 0 50 29');
    context.fillStyle = box.color || '#fffdf5';
    context.fill(faceOpening);
    if (box.skinImage) {
      context.save();
      context.clip(faceOpening);
      drawArCover(context, box.skinImage, 28, 29, 44, 33, .25);
      context.restore();
    }
    fill('M37 60 L49 64 H51 L63 60 L62 73 L51 69 H49 L38 73 Z','#b94339');
    context.restore();
    return;
  }
  const robe = context.createLinearGradient(0, 47, 0, fortune ? 91 : 83);
  robe.addColorStop(0, '#ba4b3d');
  robe.addColorStop(0.58, '#ad4034');
  robe.addColorStop(0.59, '#634033');
  robe.addColorStop(0.71, '#634033');
  robe.addColorStop(0.72, '#ad4034');
  robe.addColorStop(0.92, '#ad4034');
  robe.addColorStop(0.93, fortune ? '#e9bc62' : '#fff8ea');
  fill('M34 45.5 L36 58 L15 69 L10 59 Z M66 45.5 L90 59 L85 69 L64 58 Z', '#ba4b3d');
  fill(fortune ? 'M33 47 H67 L74 91 H26 Z' : 'M33 47 H67 L74 83 H26 Z', robe);
  if (fortune) {
    fill('M8 4 H92 V9 H8 Z', '#be4435');
    fill('M12 6 A6 5 0 1 0 0 6 A6 5 0 1 0 12 6 M100 6 A6 5 0 1 0 88 6 A6 5 0 1 0 100 6', '#eab750');
    fill('M24 8 Q24 -13 50 -13 Q76 -13 76 8 Z', '#bf4535');
    fill('M24 3 H76 V10 H24 Z', '#e6af51');
    fill('M54 6 A4 3 0 1 0 46 6 A4 3 0 1 0 54 6', '#789a62');
    fill('M42 53 H58 V67 H42 Z', '#e7bb64');
    fill('M43 54 H57 V66 H43 Z', '#29201e');
    fill('M43 71 Q46 74 47 70 Q50 66 53 70 Q54 74 57 71 Q56 77 50 77 Q44 77 43 71 Z', '#edb953');
  } else {
    fill('M29 8 L41 -9 L57 -15 L67 -14 L76 -5 L66 -8 L72 8 Z', '#aa4036');
    fill('M28 6 Q48 4 72 6 L72 11 Q50 8 29 11 Z', '#fff8ea');
    fill('M79 -5 A4 3 0 1 0 71 -5 A4 3 0 1 0 79 -5', '#fff8ea');
    fill('M48 47 H52 V83 H48 Z', '#fff8ea');
    context.strokeStyle = '#eabb71';
    context.lineWidth = 0.8;
    context.strokeRect(46, 69, 8, 5);
  }
  context.restore();
}

async function createArImage() {
  const stage = get('stage');
  const avatar = get('avatar-button').querySelector('.avatar');
  const face = avatar.querySelector('.paper-face');
  const name = get('stage-name');
  const stageBox = stage.getBoundingClientRect();
  const relativeBox = (element) => {
    const box = element.getBoundingClientRect();
    return { x: box.left - stageBox.left, y: box.top - stageBox.top, width: box.width, height: box.height };
  };
  const avatarBox = relativeBox(avatar);
  const faceBox = relativeBox(face);
  const badges = [name].map((element) => ({ ...relativeBox(element), text: element.textContent,
    font: getComputedStyle(element).font }));
  const canvas = document.createElement('canvas');
  const scale = Math.min(2, 2000 / Math.max(stageBox.width, stageBox.height));
  canvas.width = Math.round(stageBox.width * scale);
  canvas.height = Math.round(stageBox.height * scale);
  const context = canvas.getContext('2d');
  context.scale(scale, scale);
  context.fillStyle = getComputedStyle(stage).getPropertyValue('--preview-color').trim() || '#f0e2d3';
  context.fillRect(0, 0, stageBox.width, stageBox.height);

  if (!camera.hidden && camera.readyState >= 2) {
    drawArCover(context, camera, 0, 0, stageBox.width, stageBox.height);
  } else {
    let source = companion.photo;
    if (companion.background !== 'photo') {
      source = 'backgrounds/' + companion.background + '.jpg';
      if (location.protocol === 'file:') {
        if (typeof arImageBackgrounds === 'undefined') {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'ar-image-backgrounds.js';
            script.onload = resolve;
            script.onerror = () => { script.remove(); reject(new Error('Backgrounds unavailable')); };
            document.head.append(script);
          });
        }
        source = arImageBackgrounds[companion.background];
      }
    }
    if (source) drawArCover(context, await decodeArImage(source), 0, 0, stageBox.width, stageBox.height, 0.55);
  }

  const mask = getComputedStyle(avatar, '::before').maskImage.match(/^url\(["']?(data:[^"']+)["']?\)$/);
  if (!mask) throw new Error('Missing avatar outline');
  const outline = new DOMParser().parseFromString(decodeURIComponent(mask[1].split(',')[1]), 'image/svg+xml').querySelector('path');
  const shape = new Path2D(outline.getAttribute('d'));
  const { x, y, width, height } = avatarBox;
  const fit = Math.min(width / 225.31, height / 248.53);
  const scaledShape = new Path2D();
  scaledShape.addPath(shape, new DOMMatrix([fit, 0, 0, fit, x + (width - 225.31 * fit) / 2, y + (height - 248.53 * fit) / 2]));
  context.save();
  context.clip(scaledShape);
  if (avatar.dataset.outfit === 'tree') context.globalAlpha = 0;
  const skin = companion.color === 'custom'
    ? getComputedStyle(avatar).getPropertyValue('--skin-photo').trim().match(/^url\("([^"]+)"\)$/)?.[1]
    : null;
  const skinImage = skin ? await decodeArImage(skin) : null;
  if (skinImage) {
    if (avatar.dataset.outfit !== 'tree') {
      drawArCover(context, skinImage, x, y, width, height);
      context.fillStyle = '#fffdf5';
      context.fillRect(x, y + height * .46, width, height * .54);
    }
  } else {
    const color = getComputedStyle(avatar).getPropertyValue('--pet').trim();
    const gradient = context.createLinearGradient(x, y, x + width, y + height);
    gradient.addColorStop(0, '#fffdf5');
    gradient.addColorStop(0.5, color);
    gradient.addColorStop(1, color);
    context.fillStyle = gradient;
    context.fillRect(x, y, width, height);
  }
  context.restore();

  drawArOutfit(context, avatar.dataset.outfit, {
    ...avatarBox, skinImage, color: getComputedStyle(avatar).getPropertyValue('--pet').trim()
  });

  const symbol = document.querySelector(face.querySelector('use').getAttribute('href'));
  const faceSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="78" height="61" viewBox="0 0 78 61" color="#634130">' +
    symbol.innerHTML + '</svg>';
  const faceImage = await decodeArImage('data:image/svg+xml,' + encodeURIComponent(faceSvg));
  const facePadding = avatar.dataset.outfit === 'tree' ? avatarBox.width * 0.06 : 0;
  const faceScale = Math.min((faceBox.width - 2 * facePadding) / 78, (faceBox.height - 2 * facePadding) / 61);
  context.drawImage(faceImage, faceBox.x + (faceBox.width - 78 * faceScale) / 2,
    faceBox.y + (faceBox.height - 61 * faceScale) / 2, 78 * faceScale, 61 * faceScale);

  const accessory = avatar.querySelector('.avatar-accessory');
  if (accessory) {
    await accessory.decode();
    const box = relativeBox(accessory);
    context.drawImage(accessory, box.x, box.y, box.width, box.height);
  }

  for (const badge of badges) {
    if (!badge.text) continue;
    context.beginPath();
    context.roundRect(badge.x, badge.y, badge.width, badge.height, badge.height / 2);
    context.fillStyle = '#fffdf7ee';
    context.fill();
    context.font = badge.font || '13px sans-serif';
    context.fillStyle = '#69442f';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(badge.text, badge.x + badge.width / 2, badge.y + badge.height / 2, badge.width - 8);
  }
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

get('save-ar-image').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const blob = await createArImage();
    if (!blob) throw new Error('Empty image');
    const file = new File([blob], '过来坐会-互动照片.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    cameraStatus.textContent = '图片已生成，可在浏览器的下载记录中找到。';
  } catch {
    cameraStatus.textContent = '这张图片暂时无法保存，请再试一次。';
  } finally {
    button.disabled = false;
  }
});

