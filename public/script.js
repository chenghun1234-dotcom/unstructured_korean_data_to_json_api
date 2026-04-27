async function switchTab(tab) {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(t => t.classList.remove('active'));
    
    document.getElementById('text-input-view').classList.add('hidden');
    document.getElementById('ocr-input-view').classList.add('hidden');

    if (tab === 'text') {
        tabs[0].classList.add('active');
        document.getElementById('text-input-view').classList.remove('hidden');
    } else {
        tabs[1].classList.add('active');
        document.getElementById('ocr-input-view').classList.remove('hidden');
    }
}

// OCR Logic using Tesseract.js
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const ocrStatus = document.getElementById('ocr-status');
const rawText = document.getElementById('raw-text');

dropZone.onclick = () => fileInput.click();

fileInput.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    ocrStatus.innerText = "이미지 처리 중... (OCR)";
    
    try {
        const worker = await Tesseract.createWorker('kor+eng');
        const ret = await worker.recognize(file);
        rawText.value = ret.data.text;
        ocrStatus.innerText = "텍스트 추출 완료! 'JSON 추출하기' 버튼을 눌러주세요.";
        await worker.terminate();
        
        switchTab('text');
    } catch (err) {
        ocrStatus.innerText = "에러: " + err.message;
    }
};

// API Call Logic
const extractBtn = document.getElementById('extract-btn');
const jsonOutput = document.getElementById('json-output');

extractBtn.onclick = async () => {
    const text = rawText.value.trim();
    if (!text) return alert("텍스트를 입력해주세요.");

    extractBtn.disabled = true;
    extractBtn.innerText = "처리 중...";
    jsonOutput.innerText = "...AI가 데이터를 분석 중입니다...";

    try {
        const response = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });

        const data = await response.json();
        jsonOutput.innerText = JSON.stringify(data, null, 2);
    } catch (err) {
        jsonOutput.innerText = "에러가 발생했습니다: " + err.message;
    } finally {
        extractBtn.disabled = false;
        extractBtn.innerText = "JSON 추출하기";
    }
};

function copyJson() {
    const text = jsonOutput.innerText;
    navigator.clipboard.writeText(text);
    alert("클립보드에 복사되었습니다!");
}
