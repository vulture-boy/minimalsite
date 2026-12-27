const gallery = document.getElementById('gallery');
const galleryData = document.getElementById('gallery-data');

if (!gallery || !galleryData) {
  throw new Error('Photo gallery markup or image data is missing.');
}

const imageDirectory = gallery.dataset.imageDirectory;
if (!imageDirectory) {
  throw new Error('Photo gallery image directory is missing.');
}

const imageFiles = JSON.parse(galleryData.textContent);
if (!Array.isArray(imageFiles)) {
  throw new TypeError('Photo gallery image data must be an array.');
}

const galleryItems = document.createDocumentFragment();
const imageBase = new URL(imageDirectory, document.baseURI);

for (const image of imageFiles) {
  if (!image || typeof image.src !== 'string' || typeof image.caption !== 'string') {
    throw new TypeError('Each photo gallery item must have a source and caption.');
  }

  const src = new URL(image.src, imageBase).href;
  const link = document.createElement('a');
  link.href = src;
  link.dataset.toggle = 'lightbox';
  link.dataset.caption = image.caption;
  link.dataset.gallery = 'base-gallery';
  link.className = 'col-md-4 mb-3';

  const thumbnail = document.createElement('div');
  thumbnail.className = 'thumb-img';

  const thumbnailImage = document.createElement('img');
  thumbnailImage.src = src;
  thumbnailImage.className = 'img-fluid';
  thumbnailImage.alt = image.caption;

  thumbnail.append(thumbnailImage);
  link.append(thumbnail);
  galleryItems.append(link);
}

gallery.replaceChildren(galleryItems);
