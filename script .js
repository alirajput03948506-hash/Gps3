// script.js
// GPS Camera Tracker - Pure HTML/CSS/JS Implementation

let currentPosition = null;
let watchId = null;
let isLiveUpdating = false;
let stream = null;
let capturedDataUrl = null;

// DOM Elements
const latitudeEl = document.getElementById('latitude');
const longitudeEl = document.getElementById('longitude');
const accuracyEl = document.getElementById('accuracy');
const currentTimeEl = document.getElementById('current-time');
const coordsFooter = document.getElementById('coords-footer');

const getLocationBtn = document.getElementById('get-location-btn');
const toggleLiveBtn = document.getElementById('toggle-live-btn');
const openMapBtn = document.getElementById('open-map-btn');

const startCameraBtn = document.getElementById('start-camera-btn');
const captureBtn = document.getElementById('capture-btn');
const stopCameraBtn = document.getElementById('stop-camera-btn');

const cameraPreview = document.getElementById('camera-preview');
const photoCanvas = document.getElementById('photo-canvas');
const capturedImage = document.getElementById('captured-image');
const downloadPhotoBtn = document.getElementById('download-photo-btn');
const clearPhotoBtn = document.getElementById('clear-photo-btn');

const locationError = document.getElementById('location-error');
const cameraError = document.getElementById('camera-error');

const modal = document.getElementById('permission-modal');
const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');
const modalCloseBtn = document.getElementById('modal-close-btn');

// Update current time every second
function updateCurrentTime() {
    const now = new Date();
    const options = { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit',
        second: '2-digit'
    };
    currentTimeEl.textContent = now.toLocaleDateString('en-US', options);
}

setInterval(updateCurrentTime, 1000);
updateCurrentTime();

// Show modal
function showModal(title, message) {
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modal.style.display = 'flex';
}

// Hide modal
modalCloseBtn.addEventListener('click', () => {
    modal.style.display = 'none';
});

// Get location
async function getCurrentLocation() {
    locationError.style.display = 'none';
    
    if (!navigator.geolocation) {
        showModal("Geolocation Not Supported", "Your browser does not support geolocation.");
        return;
    }

    getLocationBtn.disabled = true;
    getLocationBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Getting location...`;

    navigator.geolocation.getCurrentPosition(
        (position) => {
            handlePosition(position);
            getLocationBtn.disabled = false;
            getLocationBtn.innerHTML = `<i class="fas fa-location-crosshairs"></i> Get My Location`;
        },
        (error) => {
            handleLocationError(error);
            getLocationBtn.disabled = false;
            getLocationBtn.innerHTML = `<i class="fas fa-location-crosshairs"></i> Get My Location`;
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

function handlePosition(position) {
    currentPosition = position.coords;
    
    latitudeEl.textContent = position.coords.latitude.toFixed(6);
    longitudeEl.textContent = position.coords.longitude.toFixed(6);
    accuracyEl.textContent = `${position.coords.accuracy.toFixed(1)} m`;
    
    coordsFooter.textContent = `Lat: ${position.coords.latitude.toFixed(4)} • Lon: ${position.coords.longitude.toFixed(4)}`;
    
    // Enable map button
    openMapBtn.disabled = false;
    
    // Hide error
    locationError.style.display = 'none';
}

function handleLocationError(error) {
    let message = '';
    
    switch(error.code) {
        case error.PERMISSION_DENIED:
            message = "Location access was denied. Please allow location permission and try again.";
            break;
        case error.POSITION_UNAVAILABLE:
            message = "Location information is unavailable.";
            break;
        case error.TIMEOUT:
            message = "Location request timed out. Please try again.";
            break;
        default:
            message = "An unknown error occurred while fetching location.";
    }
    
    locationError.textContent = message;
    locationError.style.display = 'block';
}

// Live location updates
function toggleLiveUpdates() {
    if (isLiveUpdating) {
        // Stop live updates
        if (watchId) {
            navigator.geolocation.clearWatch(watchId);
            watchId = null;
        }
        isLiveUpdating = false;
        toggleLiveBtn.innerHTML = `<i class="fas fa-sync"></i> <span id="live-text">Start Live Updates</span>`;
        toggleLiveBtn.classList.remove('live-pulse');
    } else {
        // Start live updates
        if (!navigator.geolocation) return;
        
        watchId = navigator.geolocation.watchPosition(
            (position) => {
                handlePosition(position);
            },
            (error) => {
                console.error("Watch error:", error);
                // Don't show error every time for live mode
            },
            {
                enableHighAccuracy: true,
                maximumAge: 3000,
                timeout: 8000
            }
        );
        
        isLiveUpdating = true;
        toggleLiveBtn.innerHTML = `<i class="fas fa-sync fa-spin"></i> <span id="live-text">Stop Live Updates</span>`;
        toggleLiveBtn.classList.add('live-pulse');
    }
}

// Open location in maps
function openInMaps() {
    if (!currentPosition) return;
    
    const lat = currentPosition.latitude;
    const lon = currentPosition.longitude;
    
    // Try OpenStreetMap first (more reliable for direct links)
    const osmUrl = `https://www.openstreetmap.org/#map=18/\( {lat}/ \){lon}`;
    window.open(osmUrl, '_blank');
}

// Camera functions
async function startCamera() {
    cameraError.style.display = 'none';
    
    try {
        // Stop any existing stream
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' }, // Prefer back camera
            audio: false
        });
        
        cameraPreview.srcObject = stream;
        captureBtn.disabled = false;
        stopCameraBtn.disabled = false;
        startCameraBtn.disabled = true;
        
    } catch (err) {
        console.error("Camera error:", err);
        let msg = "Could not access camera. ";
        
        if (err.name === 'NotAllowedError') {
            msg += "Please allow camera permission.";
        } else if (err.name === 'NotFoundError') {
            msg += "No camera found on this device.";
        } else {
            msg += err.message;
        }
        
        cameraError.textContent = msg;
        cameraError.style.display = 'block';
    }
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    cameraPreview.srcObject = null;
    captureBtn.disabled = true;
    stopCameraBtn.disabled = true;
    startCameraBtn.disabled = false;
}

function capturePhoto() {
    if (!stream) return;
    
    // Set canvas dimensions to match video
    photoCanvas.width = cameraPreview.videoWidth;
    photoCanvas.height = cameraPreview.videoHeight;
    
    const ctx = photoCanvas.getContext('2d');
    ctx.drawImage(cameraPreview, 0, 0, photoCanvas.width, photoCanvas.height);
    
    // Get data URL
    capturedDataUrl = photoCanvas.toDataURL('image/png');
    
    // Show captured image
    capturedImage.src = capturedDataUrl;
    downloadPhotoBtn.disabled = false;
    clearPhotoBtn.disabled = false;
}

// Download photo
function downloadPhoto() {
    if (!capturedDataUrl) return;
    
    const link = document.createElement('a');
    link.download = `gps-photo-${new Date().toISOString().slice(0,19).replace(/:/g, '-')}.png`;
    link.href = capturedDataUrl;
    link.click();
}

// Clear photo
function clearPhoto() {
    capturedDataUrl = null;
    capturedImage.src = '';
    downloadPhotoBtn.disabled = true;
    clearPhotoBtn.disabled = true;
}

// Event Listeners
getLocationBtn.addEventListener('click', getCurrentLocation);
toggleLiveBtn.addEventListener('click', toggleLiveUpdates);
openMapBtn.addEventListener('click', openInMaps);

startCameraBtn.addEventListener('click', startCamera);
captureBtn.addEventListener('click', capturePhoto);
stopCameraBtn.addEventListener('click', stopCamera);
downloadPhotoBtn.addEventListener('click', downloadPhoto);
clearPhotoBtn.addEventListener('click', clearPhoto);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'c' || e.key === 'C') {
        if (!captureBtn.disabled) capturePhoto();
    }
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (watchId) navigator.geolocation.clearWatch(watchId);
    if (stream) stream.getTracks().forEach(track => track.stop());
});

// Initial welcome message
setTimeout(() => {
    console.log('%cGPS Camera Tracker initialized successfully!', 'color: #67e8f9; font-size: 14px;');
}, 800);

