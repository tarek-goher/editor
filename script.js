// ============================================
// متغيرات عامة
// ============================================
let originalImage = null;
let currentImage = null;
let canvas = null;
let ctx = null;
let originalCanvas = null;
let originalCtx = null;
let currentZoom = 1;
let rotationAngle = 0;
let isFlippedH = false;
let isFlippedV = false;

// إعدادات الفلاتر
let filters = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    hue: 0,
    blur: 0,
    sharpen: 100,
    temperature: 0,
    smooth: 0
};

// ============================================
// تهيئة التطبيق
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    initializeElements();
    setupEventListeners();
});

function initializeElements() {
    canvas = document.getElementById('mainCanvas');
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    originalCanvas = document.getElementById('originalCanvas');
    originalCtx = originalCanvas.getContext('2d');
}

// ============================================
// Event Listeners
// ============================================
function setupEventListeners() {
    // رفع الصورة
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const selectFileBtn = document.getElementById('selectFileBtn');

    selectFileBtn.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileSelect);

    // Drag and Drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            loadImage(file);
        }
    });

    // أزرار الهيدر
    document.getElementById('resetBtn').addEventListener('click', resetAll);
    document.getElementById('downloadBtn').addEventListener('click', showQualitySelector);

    // أزرار الأدوات الأساسية
    document.querySelectorAll('.tool-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tool = btn.dataset.tool;
            handleToolClick(tool);
        });
    });

    // Sliders
    setupSliders();

    // الفلاتر
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            applyFilter(btn.dataset.filter);
        });
    });

    // Zoom
    document.getElementById('zoomIn').addEventListener('click', () => zoomCanvas(1.2));
    document.getElementById('zoomOut').addEventListener('click', () => zoomCanvas(0.8));
    document.getElementById('zoomFit').addEventListener('click', () => zoomCanvas('fit'));
    document.getElementById('compareBtn').addEventListener('click', toggleCompare);

    // أدوات ذكية
    document.getElementById('removeBackground').addEventListener('click', removeBackground);
    document.getElementById('autoEnhance').addEventListener('click', autoEnhance);

    // Quality Selector
    document.querySelectorAll('.quality-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.quality-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    document.getElementById('confirmDownload').addEventListener('click', downloadImage);
    document.getElementById('cancelDownload').addEventListener('click', hideQualitySelector);
}

function setupSliders() {
    const sliders = ['brightness', 'contrast', 'saturation', 'hue', 'blur', 'sharpen', 'temperature', 'smooth'];
    
    sliders.forEach(sliderId => {
        const slider = document.getElementById(sliderId);
        const valueDisplay = slider.nextElementSibling;
        
        slider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            filters[sliderId] = value;
            
            // تحديث العرض
            if (sliderId === 'hue') {
                valueDisplay.textContent = value + '°';
            } else if (sliderId === 'blur') {
                valueDisplay.textContent = value + 'px';
            } else if (sliderId === 'temperature') {
                valueDisplay.textContent = value;
            } else {
                valueDisplay.textContent = value + '%';
            }
            
            applyFilters();
        });
    });
}

// ============================================
// تحميل الصورة
// ============================================
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        loadImage(file);
    }
}

function loadImage(file) {
    showLoading();
    
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            originalImage = img;
            currentImage = img;
            
            // إعداد Canvas
            canvas.width = img.width;
            canvas.height = img.height;
            originalCanvas.width = img.width;
            originalCanvas.height = img.height;
            
            // رسم الصورة الأصلية
            originalCtx.drawImage(img, 0, 0);
            ctx.drawImage(img, 0, 0);
            
            // إظهار منطقة التحرير
            document.getElementById('uploadSection').classList.add('hidden');
            document.getElementById('editorSection').classList.remove('hidden');
            
            hideLoading();
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// ============================================
// الأدوات الأساسية
// ============================================
function handleToolClick(tool) {
    showLoading();
    
    setTimeout(() => {
        switch(tool) {
            case 'rotate':
                rotateImage();
                break;
            case 'flip-h':
                flipHorizontal();
                break;
            case 'flip-v':
                flipVertical();
                break;
            case 'crop':
                alert('ميزة القص ستتوفر قريبًا!');
                hideLoading();
                break;
        }
    }, 100);
}

function rotateImage() {
    rotationAngle = (rotationAngle + 90) % 360;
    
    // تبديل الأبعاد عند 90 أو 270 درجة
    if (rotationAngle === 90 || rotationAngle === 270) {
        [canvas.width, canvas.height] = [canvas.height, canvas.width];
    }
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotationAngle * Math.PI) / 180);
    ctx.translate(-originalImage.width / 2, -originalImage.height / 2);
    ctx.drawImage(originalImage, 0, 0);
    ctx.restore();
    
    applyFilters();
    hideLoading();
}

function flipHorizontal() {
    isFlippedH = !isFlippedH;
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    applyFilters();
    hideLoading();
}

function flipVertical() {
    isFlippedV = !isFlippedV;
    ctx.save();
    ctx.translate(0, canvas.height);
    ctx.scale(1, -1);
    ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    applyFilters();
    hideLoading();
}

// ============================================
// تطبيق الفلاتر
// ============================================
function applyFilters() {
    if (!originalImage) return;
    
    // رسم الصورة الأصلية أولاً
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // تطبيق التحويلات
    ctx.save();
    
    if (isFlippedH || isFlippedV) {
        ctx.translate(
            isFlippedH ? canvas.width : 0,
            isFlippedV ? canvas.height : 0
        );
        ctx.scale(
            isFlippedH ? -1 : 1,
            isFlippedV ? -1 : 1
        );
    }
    
    ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    
    // الحصول على بيانات الصورة
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // تطبيق الفلاتر
    for (let i = 0; i < data.length; i += 4) {
        let r = data[i];
        let g = data[i + 1];
        let b = data[i + 2];
        
        // Brightness
        const brightnessFactor = filters.brightness / 100;
        r *= brightnessFactor;
        g *= brightnessFactor;
        b *= brightnessFactor;
        
        // Contrast
        const contrastFactor = (filters.contrast / 100);
        r = ((r / 255 - 0.5) * contrastFactor + 0.5) * 255;
        g = ((g / 255 - 0.5) * contrastFactor + 0.5) * 255;
        b = ((b / 255 - 0.5) * contrastFactor + 0.5) * 255;
        
        // Temperature (Warm/Cool)
        if (filters.temperature > 0) {
            r += filters.temperature * 0.5;
            b -= filters.temperature * 0.3;
        } else {
            b += Math.abs(filters.temperature) * 0.5;
            r -= Math.abs(filters.temperature) * 0.3;
        }
        
        // Saturation
        const gray = 0.2989 * r + 0.5870 * g + 0.1140 * b;
        const satFactor = filters.saturation / 100;
        r = gray + (r - gray) * satFactor;
        g = gray + (g - gray) * satFactor;
        b = gray + (b - gray) * satFactor;
        
        // Smooth (تنعيم)
        if (filters.smooth > 0) {
            const smoothFactor = filters.smooth / 100;
            const avgColor = (r + g + b) / 3;
            r = r * (1 - smoothFactor * 0.3) + avgColor * (smoothFactor * 0.3);
            g = g * (1 - smoothFactor * 0.3) + avgColor * (smoothFactor * 0.3);
            b = b * (1 - smoothFactor * 0.3) + avgColor * (smoothFactor * 0.3);
        }
        
        // Clamp values
        data[i] = Math.max(0, Math.min(255, r));
        data[i + 1] = Math.max(0, Math.min(255, g));
        data[i + 2] = Math.max(0, Math.min(255, b));
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    // تطبيق CSS Filters للتأثيرات السريعة
    let cssFilter = '';
    
    if (filters.hue !== 0) {
        cssFilter += `hue-rotate(${filters.hue}deg) `;
    }
    
    if (filters.blur > 0) {
        cssFilter += `blur(${filters.blur}px) `;
    }
    
    if (filters.sharpen !== 100) {
        const sharpness = (filters.sharpen - 100) / 100;
        cssFilter += `contrast(${100 + sharpness * 50}%) `;
    }
    
    canvas.style.filter = cssFilter;
}

// ============================================
// الفلاتر الجاهزة
// ============================================
function applyFilter(filterName) {
    showLoading();
    
    setTimeout(() => {
        // إعادة تعيين الفلاتر
        resetFilters();
        
        switch(filterName) {
            case 'none':
                break;
            case 'grayscale':
                canvas.style.filter = 'grayscale(100%)';
                break;
            case 'sepia':
                canvas.style.filter = 'sepia(100%)';
                break;
            case 'vintage':
                filters.contrast = 110;
                filters.saturation = 80;
                filters.temperature = 20;
                canvas.style.filter = 'sepia(30%) contrast(110%)';
                break;
            case 'cool':
                filters.temperature = -40;
                filters.saturation = 120;
                applyFilters();
                break;
            case 'warm':
                filters.temperature = 40;
                filters.saturation = 110;
                filters.brightness = 105;
                applyFilters();
                break;
            case 'dramatic':
                filters.contrast = 140;
                filters.brightness = 90;
                filters.saturation = 130;
                applyFilters();
                break;
            case 'instagram':
                filters.contrast = 110;
                filters.saturation = 120;
                filters.brightness = 105;
                canvas.style.filter = 'saturate(120%) contrast(110%)';
                break;
        }
        
        updateSliderDisplays();
        hideLoading();
    }, 100);
}

function resetFilters() {
    filters = {
        brightness: 100,
        contrast: 100,
        saturation: 100,
        hue: 0,
        blur: 0,
        sharpen: 100,
        temperature: 0,
        smooth: 0
    };
    canvas.style.filter = '';
}

function updateSliderDisplays() {
    document.getElementById('brightness').value = filters.brightness;
    document.getElementById('contrast').value = filters.contrast;
    document.getElementById('saturation').value = filters.saturation;
    document.getElementById('hue').value = filters.hue;
    document.getElementById('blur').value = filters.blur;
    document.getElementById('sharpen').value = filters.sharpen;
    document.getElementById('temperature').value = filters.temperature;
    document.getElementById('smooth').value = filters.smooth;
    
    // تحديث العرض
    document.querySelectorAll('.slider-control').forEach(control => {
        const slider = control.querySelector('input[type="range"]');
        const valueDisplay = control.querySelector('.slider-value');
        const id = slider.id;
        
        if (id === 'hue') {
            valueDisplay.textContent = slider.value + '°';
        } else if (id === 'blur') {
            valueDisplay.textContent = slider.value + 'px';
        } else if (id === 'temperature') {
            valueDisplay.textContent = slider.value;
        } else {
            valueDisplay.textContent = slider.value + '%';
        }
    });
}

// ============================================
// أدوات ذكية
// ============================================
function removeBackground() {
    showLoading();
    
    setTimeout(() => {
        alert('🤖 إزالة الخلفية بالذكاء الاصطناعي ستتوفر قريبًا!\n\nهذه الميزة تحتاج API خارجي مثل:\n- Remove.bg API\n- Cloudinary AI\n- TensorFlow.js\n\nحاليًا الموقع يعمل بدون API كما طلبت 😊');
        hideLoading();
    }, 500);
}

function autoEnhance() {
    showLoading();
    
    setTimeout(() => {
        // تحسين تلقائي بسيط
        filters.brightness = 105;
        filters.contrast = 110;
        filters.saturation = 115;
        filters.sharpen = 110;
        filters.smooth = 10;
        
        applyFilters();
        updateSliderDisplays();
        
        hideLoading();
    }, 800);
}

// ============================================
// Zoom و المقارنة
// ============================================
function zoomCanvas(factor) {
    if (factor === 'fit') {
        currentZoom = 1;
        canvas.style.transform = 'scale(1)';
    } else {
        currentZoom *= factor;
        currentZoom = Math.max(0.5, Math.min(3, currentZoom));
        canvas.style.transform = `scale(${currentZoom})`;
    }
}

let isComparing = false;
function toggleCompare() {
    isComparing = !isComparing;
    
    if (isComparing) {
        originalCanvas.classList.remove('hidden');
        canvas.style.opacity = '0';
    } else {
        originalCanvas.classList.add('hidden');
        canvas.style.opacity = '1';
    }
}

// ============================================
// التحميل والحفظ
// ============================================
function showQualitySelector() {
    if (!originalImage) {
        alert('من فضلك قم برفع صورة أولاً!');
        return;
    }
    document.getElementById('qualitySelector').classList.remove('hidden');
}

function hideQualitySelector() {
    document.getElementById('qualitySelector').classList.add('hidden');
}

function downloadImage() {
    const quality = parseFloat(document.querySelector('.quality-btn.active').dataset.quality);
    const format = document.querySelector('input[name="format"]:checked').value;
    
    showLoading();
    hideQualitySelector();
    
    setTimeout(() => {
        // إنشاء canvas نهائي بدون CSS filters
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = canvas.width;
        finalCanvas.height = canvas.height;
        const finalCtx = finalCanvas.getContext('2d');
        
        // رسم الصورة المعدلة
        finalCtx.drawImage(canvas, 0, 0);
        
        // تحديد نوع الملف
        let mimeType;
        let extension;
        
        switch(format) {
            case 'png':
                mimeType = 'image/png';
                extension = 'png';
                break;
            case 'jpg':
                mimeType = 'image/jpeg';
                extension = 'jpg';
                break;
            case 'webp':
                mimeType = 'image/webp';
                extension = 'webp';
                break;
        }
        
        // تحويل إلى Blob وتحميل
        finalCanvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `edited-photo-${Date.now()}.${extension}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            hideLoading();
        }, mimeType, quality);
    }, 500);
}

// ============================================
// إعادة التعيين
// ============================================
function resetAll() {
    if (!originalImage) return;
    
    if (confirm('هل أنت متأكد من إعادة تعيين جميع التعديلات؟')) {
        showLoading();
        
        setTimeout(() => {
            // إعادة تعيين كل شيء
            resetFilters();
            rotationAngle = 0;
            isFlippedH = false;
            isFlippedV = false;
            currentZoom = 1;
            
            // إعادة رسم الصورة الأصلية
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(originalImage, 0, 0);
            canvas.style.filter = '';
            canvas.style.transform = 'scale(1)';
            
            // إعادة تعيين الأزرار
            document.querySelectorAll('.filter-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            document.querySelector('.filter-btn[data-filter="none"]').classList.add('active');
            
            updateSliderDisplays();
            hideLoading();
        }, 500);
    }
}

// ============================================
// Loading Overlay
// ============================================
function showLoading() {
    document.getElementById('loadingOverlay').classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.add('hidden');
}

// ============================================
// اختصارات لوحة المفاتيح
// ============================================
document.addEventListener('keydown', (e) => {
    if (!originalImage) return;
    
    // Ctrl/Cmd + Z للتراجع
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        resetAll();
    }
    
    // Ctrl/Cmd + S للحفظ
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        showQualitySelector();
    }
    
    // R للتدوير
    if (e.key === 'r' || e.key === 'R') {
        rotateImage();
    }
    
    // + للتكبير
    if (e.key === '+' || e.key === '=') {
        zoomCanvas(1.2);
    }
    
    // - للتصغير
    if (e.key === '-' || e.key === '_') {
        zoomCanvas(0.8);
    }
    
    // 0 للملائمة
    if (e.key === '0') {
        zoomCanvas('fit');
    }
});

console.log('🎨 Photo Editor Pro - Ready!');
console.log('📸 مميزات متوفرة:');
console.log('✅ رفع وسحب وإفلات الصور');
console.log('✅ تدوير وقلب الصور');
console.log('✅ تعديل السطوع والتباين والتشبع');
console.log('✅ تأثيرات البلور والتنعيم');
console.log('✅ درجات الحرارة (دافئ/بارد)');
console.log('✅ 8 فلاتر جاهزة');
console.log('✅ Zoom والمقارنة Before/After');
console.log('✅ تصدير بجودات مختلفة (PNG, JPG, WebP)');
console.log('✅ اختصارات لوحة المفاتيح');
console.log('🔥 اختصارات مفيدة:');
console.log('Ctrl+Z: إعادة تعيين');
console.log('Ctrl+S: حفظ الصورة');
console.log('R: تدوير');
console.log('+/-: تكبير/تصغير');
console.log('0: ملائمة الشاشة');