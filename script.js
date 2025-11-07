let images = [];
let currentFrame = 0;
let isPlaying = false;
let lastFrameTime = 0;
let canvasCreated = false;
let mediaRecorder;
let recordedChunks = [];
let isRecording = false; // 영상 녹화 중인지 확인

function setup() {
    // Canvas는 파일 선택 후 동적으로 생성됨
}

function draw() {
    if (!isPlaying || images.length === 0) return;

    const delayInput = document.getElementById('delayInput');
    const delay = parseInt(delayInput.value) || 100;
    const currentTime = millis();

    if (currentTime - lastFrameTime >= delay) {
        background(0);
        displayImage(images[currentFrame]);
        
        // 영상 녹화 중이 아닐 때만 스톱워치 표시
        if (!isRecording) {
            drawStopwatch();
        }
        
        currentFrame = (currentFrame + 1) % images.length;
        lastFrameTime = currentTime;
    }
}

function displayImage(img) {
    if (!img) return;
    
    const imgAspect = img.width / img.height;
    const canvasAspect = width / height;
    
    let drawWidth, drawHeight, x, y;
    
    if (imgAspect > canvasAspect) {
        drawWidth = width;
        drawHeight = width / imgAspect;
        x = 0;
        y = (height - drawHeight) / 2;
    } else {
        drawHeight = height;
        drawWidth = height * imgAspect;
        x = (width - drawWidth) / 2;
        y = 0;
    }
    
    image(img, x, y, drawWidth, drawHeight);
}

function drawStopwatch() {
    const delayInput = document.getElementById('delayInput');
    const delay = parseInt(delayInput.value) || 100;
    const totalSeconds = (currentFrame * delay) / 1000;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const milliseconds = Math.floor((totalSeconds % 1) * 100);
    
    const timeText = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(milliseconds).padStart(2, '0')}`;
    
    fill(0, 0, 0, 180);
    noStroke();
    rect(width - 250, 20, 230, 80, 10);
    
    fill(255, 255, 255);
    textAlign(CENTER, CENTER);
    textSize(36);
    textStyle(BOLD);
    text(timeText, width - 135, 60);
    
    textSize(16);
    fill(200, 200, 200);
    text(`Frame: ${currentFrame + 1}/${images.length}`, width - 135, 90);
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    images = [];
    let loadedCount = 0;

    const statusDiv = document.getElementById('status');
    statusDiv.style.display = 'block';
    statusDiv.textContent = '이미지 로딩 중...';

    files.forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                const p5img = createImage(img.width, img.height);
                p5img.drawingContext.drawImage(img, 0, 0);
                p5img.loadPixels();
                
                images[index] = p5img;
                loadedCount++;
                
                if (loadedCount === files.length) {
                    images = images.filter(img => img !== undefined);
                    const imageInfo = document.getElementById('imageInfo');
                    const playBtn = document.getElementById('playBtn');
                    const downloadBtn = document.getElementById('downloadBtn');
                    const videoBtn = document.getElementById('videoBtn');
                    
                    imageInfo.textContent = `선택된 이미지: ${images.length}장`;
                    playBtn.disabled = false;
                    downloadBtn.disabled = false;
                    videoBtn.disabled = false;
                    statusDiv.textContent = '이미지 로딩 완료! 재생 또는 저장 버튼을 눌러주세요.';
                    
                    if (!canvasCreated) {
                        createCanvas(800, 600).parent('canvas-container');
                        canvasCreated = true;
                    }
                    background(0);
                    if (images.length > 0) {
                        displayImage(images[0]);
                    }
                }
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function startAnimation() {
    if (images.length === 0) return;
    
    isPlaying = true;
    currentFrame = 0;
    lastFrameTime = millis();
    
    const playBtn = document.getElementById('playBtn');
    const stopBtn = document.getElementById('stopBtn');
    const statusDiv = document.getElementById('status');
    
    playBtn.disabled = true;
    stopBtn.disabled = false;
    statusDiv.style.display = 'block';
    statusDiv.textContent = '재생 중...';
}

function stopAnimation() {
    isPlaying = false;
    
    const playBtn = document.getElementById('playBtn');
    const stopBtn = document.getElementById('stopBtn');
    const statusDiv = document.getElementById('status');
    
    playBtn.disabled = false;
    stopBtn.disabled = true;
    statusDiv.textContent = '정지됨.';
}

function downloadGIF() {
    if (images.length === 0) return;
    
    const statusDiv = document.getElementById('status');
    const downloadBtn = document.getElementById('downloadBtn');
    const delayInput = document.getElementById('delayInput');
    
    statusDiv.style.display = 'block';
    statusDiv.textContent = 'GIF 생성 중... 잠시만 기다려주세요.';
    downloadBtn.disabled = true;
    
    const delay = parseInt(delayInput.value) || 100;
    
    const gif = new GIF({
        workers: 2,
        quality: 10,
        width: 800,
        height: 600,
        workerScript: 'https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js'
    });
    
    currentFrame = 0;
    
    function addFrameToGif() {
        if (currentFrame < images.length) {
            background(0);
            displayImage(images[currentFrame]);
            drawStopwatch();
            
            const canvas = document.querySelector('canvas');
            gif.addFrame(canvas, {delay: delay, copy: true});
            
            currentFrame++;
            setTimeout(addFrameToGif, 10);
        } else {
            gif.on('finished', function(blob) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'stopwatch-animation.gif';
                a.click();
                URL.revokeObjectURL(url);
                
                statusDiv.textContent = 'GIF가 저장되었습니다!';
                downloadBtn.disabled = false;
                currentFrame = 0;
                background(0);
                if (images.length > 0) {
                    displayImage(images[0]);
                }
            });
            
            gif.render();
        }
    }
    
    addFrameToGif();
}

async function saveAsVideo() {
    if (images.length === 0) return;
    
    const statusDiv = document.getElementById('status');
    const videoBtn = document.getElementById('videoBtn');
    const delayInput = document.getElementById('delayInput');
    
    statusDiv.style.display = 'block';
    statusDiv.textContent = '영상 생성 중... 잠시만 기다려주세요.';
    videoBtn.disabled = true;
    
    const canvas = document.querySelector('canvas');
    const stream = canvas.captureStream(30);
    
    recordedChunks = [];
    
    // MP4 지원 확인 (대부분의 브라우저는 WebM만 지원)
    let mimeType = 'video/webm;codecs=vp9';
    if (MediaRecorder.isTypeSupported('video/webm;codecs=h264')) {
        mimeType = 'video/webm;codecs=h264';
    }
    
    mediaRecorder = new MediaRecorder(stream, {
        mimeType: mimeType,
        videoBitsPerSecond: 2500000
    });
    
    mediaRecorder.ondataavailable = function(event) {
        if (event.data.size > 0) {
            recordedChunks.push(event.data);
        }
    };
    
    mediaRecorder.onstop = async function() {
        const blob = new Blob(recordedChunks, { type: 'video/webm' });
        
        // FFmpeg.wasm을 사용하여 MP4로 변환 시도
        try {
            // FFmpeg이 로드되어 있다면 MP4로 변환
            if (typeof FFmpeg !== 'undefined') {
                statusDiv.textContent = 'MP4로 변환 중...';
                // MP4 변환 로직은 FFmpeg.wasm 라이브러리 필요
                // 현재는 WebM으로 저장
                downloadVideo(blob, 'webm');
            } else {
                // FFmpeg이 없으면 WebM으로 저장
                downloadVideo(blob, 'webm');
            }
        } catch (error) {
            console.error('변환 오류:', error);
            downloadVideo(blob, 'webm');
        }
        
        statusDiv.textContent = '영상이 저장되었습니다!';
        videoBtn.disabled = false;
        isPlaying = false;
        isRecording = false;
        currentFrame = 0;
    };
    
    // 녹화 시작
    isRecording = true;
    mediaRecorder.start();
    
    currentFrame = 0;
    isPlaying = true;
    lastFrameTime = millis();
    
    const delay = parseInt(delayInput.value) || 100;
    const totalDuration = images.length * delay;
    
    setTimeout(() => {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
        }
    }, totalDuration + 500);
}

function downloadVideo(blob, format) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stopwatch-video.${format}`;
    a.click();
    URL.revokeObjectURL(url);
}

window.addEventListener('load', function() {
    const fileInput = document.getElementById('fileInput');
    const playBtn = document.getElementById('playBtn');
    const stopBtn = document.getElementById('stopBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const videoBtn = document.getElementById('videoBtn');
    
    fileInput.addEventListener('change', handleFileSelect);
    playBtn.addEventListener('click', startAnimation);
    stopBtn.addEventListener('click', stopAnimation);
    downloadBtn.addEventListener('click', downloadGIF);
    videoBtn.addEventListener('click', saveAsVideo);
});