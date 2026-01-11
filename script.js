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
    console.log('🎨 Photo Editor Pro - Starting...');
    console.log('📱 Device:', window.innerWidth < 768 ? 'Mobile' : 'Desktop');
    initializeElements();
    setupEventListeners();
    console.log('✅ Editor Ready!');
});

function initializeElements() {
    canvas = document.getElementById('mainCanvas');
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    originalCanvas = document.getElementById('originalCanvas');
    originalCtx = originalCanvas.getContext('2d');
    
    if (!canvas || !ctx || !originalCanvas || !originalCtx) {
        console.error('❌ Canvas elements not found!');
    } else {
        console.log('✅ Canvas initialized');
    }
}

// ============================================
// Event Listeners
// ============================================
function setupEventListeners() {
    // رفع الصورة
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const selectFileBtn = document.getElementById('selectFileBtn');

    if (selectFileBtn) selectFileBtn.addEventListener('click', () => fileInput.click());
    if (uploadArea) uploadArea.addEventListener('click', () => fileInput.click());
    if (fileInput) fileInput.addEventListener('change', handleFileSelect);

    // Drag and Drop
    if (uploadArea) {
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
                if (file.size > 10 * 1024 * 1024) {
                    alert('❌ الصورة كبيرة جداً! يرجى اختيار صورة أقل من 10MB');
                    return;
                }
                console.log('📥 Drop file:', file.name);
                loadImage(file);
            } else {
                alert('❌ يرجى اختيار صورة فقط!');
            }
        });
    }

    // أزرار الهيدر
    const resetBtn = document.getElementById('resetBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    if (resetBtn) resetBtn.addEventListener('click', resetAll);
    if (downloadBtn) downloadBtn.addEventListener('click', showQualitySelector);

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
    const zoomIn = document.getElementById('zoomIn');
    const zoomOut = document.getElementById('zoomOut');
    const zoomFit = document.getElementById('zoomFit');
    const compareBtn = document.getElementById('compareBtn');
    
    if (zoomIn) zoomIn.addEventListener('click', () => zoomCanvas(1.2));
    if (zoomOut) zoomOut.addEventListener('click', () => zoomCanvas(0.8));
    if (zoomFit) zoomFit.addEventListener('click', () => zoomCanvas('fit'));
    if (compareBtn) compareBtn.addEventListener('click', toggleCompare);

    // أدوات ذكية
    const removeBg = document.getElementById('removeBackground');
    const autoEnh = document.getElementById('autoEnhance');
    if (removeBg) removeBg.addEventListener('click', removeBackground);
    if (autoEnh) autoEnh.addEventListener('click', autoEnhance);

    // Quality Selector
    document.querySelectorAll('.quality-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.quality-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    const confirmDl = document.getElementById('confirmDownload');
    const cancelDl = document.getElementById('cancelDownload');
    if (confirmDl) confirmDl.addEventListener('click', downloadImage);
    if (cancelDl) cancelDl.addEventListener('click', hideQualitySelector);
}

function setupSliders() {
    const sliders = ['brightness', 'contrast', 'saturation', 'hue', 'blur', 'sharpen', 'temperature', 'smooth'];
    
    sliders.forEach(sliderId => {
        const slider = document.getElementById(sliderId);
        if (!slider) return;
        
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
// تحميل الصورة - نسخة مصححة
// ============================================

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    console.log('📁 نوع الملف:', file.type);
    console.log('📁 حجم الملف:', (file.size / 1024 / 1024).toFixed(2) + ' MB');
    
    // التحقق من نوع الملف
    const supportedTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/heic',
        'image/heif',
        'image/x-heic',
        'image/x-heif'
    ];
    
    if (!supportedTypes.includes(file.type)) {
        alert('❌ نوع الصورة غير مدعوم!\nاستخدم: JPG, PNG, WebP, أو HEIC');
        return;
    }
    
    // التحقق من حجم الملف
    if (file.size > 50 * 1024 * 1024) {
        alert('❌ الصورة كبيرة جداً! يرجى اختيار صورة أقل من 50MB');
        return;
    }
    
    console.log('✅ الملف صحيح، جاري التحميل...');
    loadImage(file);
}

function loadImage(file) {
    showLoading();
    console.log('⏳ قراءة الصورة...');
    
    // معالجة خاصة للصور HEIC من الآيفون
    if (file.type === 'image/heic' || file.type === 'image/heif' || 
        file.type === 'image/x-heic' || file.type === 'image/x-heif') {
        console.log('📱 تم اكتشاف صورة HEIC من الآيفون');
        alert('⚠️ صور الآيفون (HEIC) غير مدعومة مباشرة.\nيرجى تحويل الصورة إلى JPG أولاً.');
        hideLoading();
        return;
    }
    
    const reader = new FileReader();
    let loadTimeout;
    
    reader.onload = (e) => {
        console.log('✅ تم قراءة الملف');
        
        const img = new Image();
        
        // تعيين timeout للصورة
        loadTimeout = setTimeout(() => {
            console.error('❌ انتهت مهلة تحميل الصورة (30 ثانية)');
            alert('❌ استغرق تحميل الصورة وقتاً طويلاً جداً');
            hideLoading();
        }, 30000);
        
        img.onload = function() {
            clearTimeout(loadTimeout); // إلغاء الـ timeout
            
            try {
                console.log('✅ تم تحميل الصورة:', img.width + 'x' + img.height);
                
                // حساب الحجم الأمثل بناءً على الجهاز
                let width = img.width;
                let height = img.height;
                
                const isMobile = window.innerWidth < 768;
                const maxSize = isMobile ? 1000 : 2400;
                
                console.log('📱 الجهاز:', isMobile ? 'موبايل' : 'ديسكتوب');
                console.log('📐 الحد الأقصى للحجم:', maxSize);
                
                // تصغير الصورة إذا كانت كبيرة
                if (width > maxSize || height > maxSize) {
                    const ratio = Math.min(maxSize / width, maxSize / height);
                    width = Math.floor(width * ratio);
                    height = Math.floor(height * ratio);
                    console.log('📐 تم تصغير الحجم إلى:', width + 'x' + height);
                }
                
                // التأكد من أن الأبعاد أرقام صحيحة
                width = Math.max(1, width);
                height = Math.max(1, height);
                
                // حفظ الصورة
                originalImage = img;
                currentImage = img;
                
                // إعادة تعيين Canvas
                console.log('🔧 إعادة تعيين Canvas...');
                canvas.width = width;
                canvas.height = height;
                originalCanvas.width = width;
                originalCanvas.height = height;
                
                // رسم الصورة على Canvas
                console.log('🎨 رسم الصورة على Canvas...');
                originalCtx.clearRect(0, 0, width, height);
                ctx.clearRect(0, 0, width, height);
                
                originalCtx.drawImage(img, 0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);
                
                // إظهار منطقة التحرير
                document.getElementById('uploadSection').classList.add('hidden');
                document.getElementById('editorSection').classList.remove('hidden');
                
                // تطبيق الفلاتر الافتراضية
                applyFilters();
                
                console.log('🎉 تم تحميل الصورة بنجاح!');
                
                // تمرير سلس على الموبايل
                if (isMobile) {
                    setTimeout(() => {
                        const container = document.getElementById('canvasContainer');
                        if (container) {
                            container.scrollIntoView({ 
                                behavior: 'smooth', 
                                block: 'center' 
                            });
                        }
                    }, 300);
                }
                
                hideLoading();
                
            } catch (err) {
                console.error('❌ خطأ غير متوقع:', err);
                alert('❌ حدث خطأ أثناء معالجة الصورة: ' + err.message);
                hideLoading();
            }
        };
        
        img.onerror = function() {
            clearTimeout(loadTimeout);
            console.error('❌ فشل تحميل الصورة');
            alert('❌ خطأ في تحميل الصورة!\nتأكد من أن الملف صورة صحيحة');
            hideLoading();
        };
        
        // تحميل الصورة من البيانات
        try {
            img.src = e.target.result;
        } catch (err) {
            clearTimeout(loadTimeout);
            console.error('❌ خطأ في تعيين src:', err);
            alert('❌ خطأ في قراءة الصورة');
            hideLoading();
        }
    };
    
    reader.onerror = () => {
        console.error('❌ فشل قراءة الملف');
        alert('❌ خطأ في قراءة الملف!');
        hideLoading();
    };
    
    reader.onabort = () => {
        console.error('❌ تم إيقاف قراءة الملف');
        alert('❌ تم إيقاف القراءة!');
        hideLoading();
    };
    
    // قراءة الملف
    try {
        reader.readAsDataURL(file);
    } catch (err) {
        console.error('❌ خطأ في قراءة الملف:', err);
        alert('❌ خطأ في قراءة الملف');
        hideLoading();
    }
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
    applyFilters();
    hideLoading();
}

function flipVertical() {
    isFlippedV = !isFlippedV;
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
        
        // Temperature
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
        
        // Smooth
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
    
    // تطبيق CSS Filters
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
    const sliderIds = ['brightness', 'contrast', 'saturation', 'hue', 'blur', 'sharpen', 'temperature', 'smooth'];
    
    sliderIds.forEach(id => {
        const slider = document.getElementById(id);
        if (!slider) return;
        
        slider.value = filters[id];
        const valueDisplay = slider.nextElementSibling;
        
        if (id === 'hue') {
            valueDisplay.textContent = filters[id] + '°';
        } else if (id === 'blur') {
            valueDisplay.textContent = filters[id] + 'px';
        } else if (id === 'temperature') {
            valueDisplay.textContent = filters[id];
        } else {
            valueDisplay.textContent = filters[id] + '%';
        }
    });
}

// ============================================
// أدوات ذكية
// ============================================
function removeBackground() {
    showLoading();
    setTimeout(() => {
        alert('🤖 إزالة الخلفية بالذكاء الاصطناعي ستتوفر قريبًا!\n\nهذه الميزة تحتاج API خارجي مثل:\n- Remove.bg API\n- Cloudinary AI\n- TensorFlow.js');
        hideLoading();
    }, 500);
}

function autoEnhance() {
    showLoading();
    setTimeout(() => {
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
    const activeQuality = document.querySelector('.quality-btn.active');
    const quality = activeQuality ? parseFloat(activeQuality.dataset.quality) : 0.95;
    const formatInput = document.querySelector('input[name="format"]:checked');
    const format = formatInput ? formatInput.value : 'png';
    
    showLoading();
    hideQualitySelector();
    
    setTimeout(() => {
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = canvas.width;
        finalCanvas.height = canvas.height;
        const finalCtx = finalCanvas.getContext('2d');
        
        finalCtx.drawImage(canvas, 0, 0);
        
        let mimeType, extension;
        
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
            default:
                mimeType = 'image/png';
                extension = 'png';
        }
        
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
            resetFilters();
            rotationAngle = 0;
            isFlippedH = false;
            isFlippedV = false;
            currentZoom = 1;
            
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
            canvas.style.filter = '';
            canvas.style.transform = 'scale(1)';
            
            document.querySelectorAll('.filter-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            const noneFilter = document.querySelector('.filter-btn[data-filter="none"]');
            if (noneFilter) noneFilter.classList.add('active');
            
            updateSliderDisplays();
            hideLoading();
        }, 500);
    }
}

// ============================================
// Loading Overlay
// ============================================
function showLoading() {
    const loading = document.getElementById('loadingOverlay');
    if (loading) loading.classList.remove('hidden');
}

function hideLoading() {
    const loading = document.getElementById('loadingOverlay');
    if (loading) loading.classList.add('hidden');
}

// ============================================
// اختصارات لوحة المفاتيح
// ============================================
document.addEventListener('keydown', (e) => {
    if (!originalImage) return;
    
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        resetAll();
    }
    
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        showQualitySelector();
    }
    
    if (e.key === 'r' || e.key === 'R') {
        rotateImage();
    }
    
    if (e.key === '+' || e.key === '=') {
        zoomCanvas(1.2);
    }
    
    if (e.key === '-' || e.key === '_') {
        zoomCanvas(0.8);
    }
    
    if (e.key === '0') {
        zoomCanvas('fit');
    }
});

