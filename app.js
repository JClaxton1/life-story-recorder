// Application State
let currentQuestionIndex = 0;
let mediaRecorder = null;
let recordedChunks = [];
let audioBlob = null;
let currentStream = null;
let recordMode = 'audio'; // 'audio' or 'video'
let interviewStarted = false;
let conversationHistory = []; // Store conversation for AI context
let currentTranscription = ''; // Store current transcription
let aiEnabled = false; // Whether AI is enabled

// Life Story Questions
const questions = [
    "What is your full name, and where were you born?",
    "Tell me about your parents and your family growing up.",
    "What are your earliest childhood memories?",
    "What was school like for you? Do you have any favorite teachers or subjects?",
    "What did you do for fun when you were young?",
    "Tell me about your first job or how you started working.",
    "How did you meet your spouse or partner?",
    "Tell me about your children and what they were like growing up.",
    "What are some of your proudest moments in life?",
    "What challenges or difficult times did you face, and how did you overcome them?",
    "What are your favorite traditions or holidays?",
    "What advice would you give to your grandchildren?",
    "What do you want people to remember about you?",
    "Is there anything else you'd like to share about your life?"
];

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    checkResumeCapability();
    loadProgress();
    checkAIEnabled();
});

function checkAIEnabled() {
    if (typeof AI_CONFIG !== 'undefined' && AI_CONFIG.enabled && 
        AI_CONFIG.apiKey && AI_CONFIG.apiKey !== 'YOUR_OPENAI_API_KEY') {
        aiEnabled = true;
        document.getElementById('ai-indicator').classList.add('active');
    } else {
        aiEnabled = false;
        document.getElementById('ai-indicator').classList.remove('active');
    }
}

function checkResumeCapability() {
    const savedProgress = localStorage.getItem('interviewProgress');
    if (savedProgress) {
        const progress = JSON.parse(savedProgress);
        if (progress.currentQuestionIndex < questions.length) {
            document.getElementById('resume-btn').style.display = 'block';
        }
    }
}

function loadProgress() {
    const savedProgress = localStorage.getItem('interviewProgress');
    if (savedProgress) {
        const progress = JSON.parse(savedProgress);
        currentQuestionIndex = progress.currentQuestionIndex || 0;
    }
    
    // Load conversation history if AI is enabled
    if (aiEnabled) {
        const savedHistory = localStorage.getItem('conversationHistory');
        if (savedHistory) {
            conversationHistory = JSON.parse(savedHistory);
        }
    }
}

function saveProgress() {
    const progress = {
        currentQuestionIndex: currentQuestionIndex,
        timestamp: new Date().toISOString()
    };
    localStorage.setItem('interviewProgress', JSON.stringify(progress));
    
    // Also save conversation history if AI is enabled
    if (aiEnabled && conversationHistory.length > 0) {
        localStorage.setItem('conversationHistory', JSON.stringify(conversationHistory));
    }
}

function startInterview() {
    interviewStarted = true;
    document.getElementById('welcome-screen').classList.add('hidden');
    document.getElementById('interview-screen').classList.remove('hidden');
    showQuestion();
}

function resumeInterview() {
    loadProgress();
    startInterview();
}

async function showQuestion() {
    // Check if we should end (for AI mode, we'll let it decide when to end)
    if (!aiEnabled && currentQuestionIndex >= questions.length) {
        showCompletionScreen();
        return;
    }

    const questionText = document.getElementById('question-text');
    
    // Use AI if enabled, otherwise use pre-set questions
    if (aiEnabled) {
        await generateAIQuestion();
    } else {
        if (currentQuestionIndex < questions.length) {
            questionText.textContent = questions[currentQuestionIndex];
        } else {
            showCompletionScreen();
            return;
        }
    }

    updateProgress();
    resetRecordingUI();
}

async function generateAIQuestion() {
    const questionText = document.getElementById('question-text');
    const aiThinking = document.getElementById('ai-thinking');
    
    try {
        aiThinking.classList.add('active');
        questionText.textContent = 'Thinking of a question...';

        const systemPrompt = `You are a warm, friendly interviewer helping someone record their life story. 
Your goal is to ask thoughtful, engaging questions that help them share meaningful memories. 
Be conversational, curious, and encouraging. Ask one question at a time. 
Keep questions clear and easy to understand.`;

        let userPrompt = '';
        
        if (conversationHistory.length === 0) {
            // First question
            userPrompt = `Start a life story interview. Ask the first question to begin. 
Make it warm and welcoming, asking about their name and where they're from.`;
        } else {
            // Build context from conversation history
            const historyText = conversationHistory.map(entry => 
                `Q: ${entry.question}\nA: ${entry.answer}`
            ).join('\n\n');
            
            userPrompt = `Based on this conversation so far:\n\n${historyText}\n\n
Generate a thoughtful follow-up question that:
1. Builds on what they just shared
2. Helps them go deeper into interesting topics
3. Is natural and conversational
4. Is clear and easy to answer
5. Continues their life story journey

Ask only ONE question.`;
        }

        const response = await callOpenAI(systemPrompt, userPrompt);
        const question = response.trim();
        
        // Check if AI suggests ending (look for completion signals)
        if (question.toLowerCase().includes('[end]') || 
            question.toLowerCase().includes('thank you for sharing') ||
            conversationHistory.length > 25) { // Safety limit
            showCompletionScreen();
            return;
        }
        
        questionText.textContent = question;
        aiThinking.classList.remove('active');
        
    } catch (error) {
        console.error('Error generating AI question:', error);
        aiThinking.classList.remove('active');
        
        // Fallback to pre-set questions
        if (currentQuestionIndex < questions.length) {
            questionText.textContent = questions[currentQuestionIndex];
            showStatus('info', 'Using standard questions (AI temporarily unavailable)');
        } else {
            showCompletionScreen();
        }
    }
}

async function callOpenAI(systemPrompt, userPrompt) {
    if (!AI_CONFIG.apiKey || AI_CONFIG.apiKey === 'YOUR_OPENAI_API_KEY') {
        throw new Error('OpenAI API key not configured');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${AI_CONFIG.apiKey}`
        },
        body: JSON.stringify({
            model: AI_CONFIG.model || 'gpt-3.5-turbo',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            temperature: 0.7,
            max_tokens: 150
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'OpenAI API error');
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

async function transcribeAudio(audioBlob) {
    if (!AI_CONFIG.apiKey || AI_CONFIG.apiKey === 'YOUR_OPENAI_API_KEY') {
        throw new Error('OpenAI API key not configured');
    }

    // Convert blob to File for FormData
    const audioFile = new File([audioBlob], 'recording.webm', { type: audioBlob.type });

    const formData = new FormData();
    formData.append('file', audioFile);
    formData.append('model', 'whisper-1');
    formData.append('language', 'en'); // Optional: specify language

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${AI_CONFIG.apiKey}`
        },
        body: formData
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Transcription error');
    }

    const data = await response.json();
    return data.text;
}

function updateProgress() {
    let progress, progressText;
    
    if (aiEnabled) {
        // For AI mode, show question count but no fixed limit
        progress = Math.min(((currentQuestionIndex + 1) / 20) * 100, 100); // Estimate 20 questions max
        progressText = `Question ${currentQuestionIndex + 1}`;
    } else {
        progress = ((currentQuestionIndex + 1) / questions.length) * 100;
        progressText = `Question ${currentQuestionIndex + 1} of ${questions.length}`;
    }
    
    document.getElementById('progress-fill').style.width = progress + '%';
    document.getElementById('progress-text').textContent = progressText;
}

function resetRecordingUI() {
    document.getElementById('record-btn').classList.remove('hidden');
    document.getElementById('stop-btn').classList.add('hidden');
    document.getElementById('save-btn').classList.add('hidden');
    document.getElementById('re-record-btn').classList.add('hidden');
    document.getElementById('recording-indicator').classList.remove('active');
    document.getElementById('audio-controls').style.display = 'none';
    document.getElementById('status-message').className = 'status-message';
    document.getElementById('status-message').textContent = '';
    document.getElementById('transcription-preview').classList.remove('active');
    recordedChunks = [];
    audioBlob = null;
    currentTranscription = '';
}

function changeMode(mode) {
    recordMode = mode;
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        stopRecording();
    }
}

async function startRecording() {
    try {
        const constraints = recordMode === 'video' 
            ? { audio: true, video: true }
            : { audio: true };

        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        
        const options = {
            mimeType: recordMode === 'video' 
                ? 'video/webm;codecs=vp8,opus'
                : 'audio/webm;codecs=opus'
        };

        // Fallback for iOS Safari
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
            options.mimeType = recordMode === 'video' 
                ? 'video/mp4'
                : 'audio/mp4';
        }

        mediaRecorder = new MediaRecorder(currentStream, options);

        recordedChunks = [];
        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                recordedChunks.push(event.data);
            }
        };

        mediaRecorder.onstop = () => {
            audioBlob = new Blob(recordedChunks, { 
                type: recordMode === 'video' 
                    ? 'video/webm' 
                    : 'audio/webm' 
            });
            showPlayback();
        };

        mediaRecorder.start();
        
        // Update UI
        document.getElementById('record-btn').classList.add('hidden');
        document.getElementById('stop-btn').classList.remove('hidden');
        document.getElementById('recording-indicator').classList.add('active');
        document.getElementById('status-message').className = 'status-message';
        document.getElementById('status-message').textContent = '';

    } catch (error) {
        console.error('Error starting recording:', error);
        showStatus('error', 'Unable to access microphone. Please check permissions.');
    }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }
    
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
        currentStream = null;
    }

    document.getElementById('stop-btn').classList.add('hidden');
    document.getElementById('recording-indicator').classList.remove('active');
}

function showPlayback() {
    const audioControls = document.getElementById('audio-controls');
    const audioUrl = URL.createObjectURL(audioBlob);
    
    if (recordMode === 'audio') {
        const audioPlayer = document.getElementById('audio-player');
        audioPlayer.src = audioUrl;
        audioControls.style.display = 'block';
    } else {
        // For video, create a video element
        audioControls.innerHTML = '<video id="video-player" style="width: 100%; margin: 20px 0; border-radius: 10px;" controls></video>';
        const videoPlayer = document.getElementById('video-player');
        videoPlayer.src = audioUrl;
        audioControls.style.display = 'block';
    }

    document.getElementById('save-btn').classList.remove('hidden');
    document.getElementById('re-record-btn').classList.remove('hidden');
}

function reRecord() {
    if (audioBlob) {
        const audioPlayer = document.getElementById('audio-player');
        const videoPlayer = document.getElementById('video-player');
        if (audioPlayer && audioPlayer.src) {
            URL.revokeObjectURL(audioPlayer.src);
        }
        if (videoPlayer && videoPlayer.src) {
            URL.revokeObjectURL(videoPlayer.src);
        }
    }
    resetRecordingUI();
}

async function saveRecording() {
    if (!audioBlob) {
        showStatus('error', 'No recording to save. Please record your answer first.');
        return;
    }

    try {
        showStatus('info', 'Processing your recording...');
        document.getElementById('save-btn').disabled = true;

        // Get current question text
        const currentQuestion = document.getElementById('question-text').textContent;
        let transcription = '';

        // Transcribe if AI is enabled
        if (aiEnabled) {
            try {
                showStatus('info', 'Transcribing your words...');
                transcription = await transcribeAudio(audioBlob);
                currentTranscription = transcription;
                
                // Show transcription preview
                document.getElementById('transcription-text').textContent = transcription;
                document.getElementById('transcription-preview').classList.add('active');
                
                // Add to conversation history
                conversationHistory.push({
                    question: currentQuestion,
                    answer: transcription,
                    timestamp: new Date().toISOString()
                });
                
                showStatus('info', 'Saving your recording...');
            } catch (transcribeError) {
                console.error('Transcription error:', transcribeError);
                showStatus('info', 'Saving recording (transcription skipped)...');
                // Continue without transcription
            }
        }

        // Generate filename
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const questionNum = String(currentQuestionIndex + 1).padStart(2, '0');
        const extension = recordMode === 'video' ? 'webm' : 'webm';
        const filename = `question-${questionNum}_${timestamp}.${extension}`;

        // Save transcription if available
        if (transcription) {
            const transcriptFilename = filename.replace('.webm', '.txt');
            const transcriptBlob = new Blob([transcription], { type: 'text/plain' });
            // Save transcription alongside audio (optional - you can enable this)
            // await uploadRecording(transcriptBlob, transcriptFilename);
        }

        // Upload based on storage method
        await uploadRecording(audioBlob, filename);

        // Clean up
        if (audioBlob) {
            const audioPlayer = document.getElementById('audio-player');
            const videoPlayer = document.getElementById('video-player');
            if (audioPlayer && audioPlayer.src && audioPlayer.src.startsWith('blob:')) {
                URL.revokeObjectURL(audioPlayer.src);
            }
            if (videoPlayer && videoPlayer.src && videoPlayer.src.startsWith('blob:')) {
                URL.revokeObjectURL(videoPlayer.src);
            }
        }

        // Move to next question
        currentQuestionIndex++;
        saveProgress();

        // For AI mode, let it continue naturally (no fixed limit)
        // For standard mode, check if we've reached the end
        if (!aiEnabled && currentQuestionIndex >= questions.length) {
            showCompletionScreen();
        } else {
            const method = typeof STORAGE_METHOD !== 'undefined' ? STORAGE_METHOD : 'download';
            if (method === 'download') {
                showStatus('success', 'Recording downloaded! Moving to next question...');
            } else {
                showStatus('success', 'Recording saved! Moving to next question...');
            }
            
            // Hide transcription preview after a moment
            setTimeout(() => {
                document.getElementById('transcription-preview').classList.remove('active');
            }, 2000);
            
            setTimeout(() => {
                showQuestion();
            }, method === 'download' ? 3000 : 1500);
        }

    } catch (error) {
        console.error('Error saving recording:', error);
        showStatus('error', 'Failed to save recording. Please try again.');
        document.getElementById('save-btn').disabled = false;
    }
}

async function uploadRecording(blob, filename) {
    const method = typeof STORAGE_METHOD !== 'undefined' ? STORAGE_METHOD : 'download';

    switch (method) {
        case 'supabase':
            return await uploadToSupabase(blob, filename);
        case 'email':
            return await sendViaEmail(blob, filename);
        case 'download':
            return await downloadFile(blob, filename);
        case 'firebase':
            return await uploadToFirebase(blob, filename);
        default:
            // Fallback to download
            return await downloadFile(blob, filename);
    }
}

async function uploadToSupabase(blob, filename) {
    if (typeof supabase === 'undefined') {
        throw new Error('Supabase not loaded. Please check your config.js and include Supabase SDK.');
    }

    if (!SUPABASE_CONFIG.url || SUPABASE_CONFIG.url === 'YOUR_SUPABASE_URL') {
        throw new Error('Supabase not configured. Please update config.js with your Supabase credentials.');
    }

    const supabaseClient = supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
    
    const { data, error } = await supabaseClient.storage
        .from(SUPABASE_CONFIG.bucketName)
        .upload(filename, blob, {
            contentType: blob.type,
            upsert: false
        });

    if (error) {
        throw new Error('Upload failed: ' + error.message);
    }

    // Get public URL
    const { data: urlData } = supabaseClient.storage
        .from(SUPABASE_CONFIG.bucketName)
        .getPublicUrl(filename);

    console.log('File uploaded successfully to Supabase:', urlData.publicUrl);
    return urlData.publicUrl;
}

async function sendViaEmail(blob, filename) {
    if (typeof emailjs === 'undefined') {
        throw new Error('EmailJS not loaded. Please check your config.js and include EmailJS SDK.');
    }

    if (!EMAIL_CONFIG.serviceId || EMAIL_CONFIG.serviceId === 'YOUR_EMAILJS_SERVICE_ID') {
        throw new Error('EmailJS not configured. Please update config.js with your EmailJS credentials.');
    }

    // Convert blob to base64 for email
    const base64 = await blobToBase64(blob);
    
    // Initialize EmailJS
    emailjs.init(EMAIL_CONFIG.publicKey);

    const templateParams = {
        to_email: EMAIL_CONFIG.recipientEmail,
        filename: filename,
        recording_data: base64,
        recording_type: blob.type,
        message: `New life story recording: ${filename}`
    };

    try {
        const response = await emailjs.send(
            EMAIL_CONFIG.serviceId,
            EMAIL_CONFIG.templateId,
            templateParams
        );
        console.log('Email sent successfully:', response);
        return 'email-sent';
    } catch (error) {
        throw new Error('Failed to send email: ' + error.text);
    }
}

async function downloadFile(blob, filename) {
    // Create download link
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    // Clean up after a delay
    setTimeout(() => URL.revokeObjectURL(url), 100);
    
    showStatus('info', 'File downloaded! You can now share it via email or WhatsApp.');
    return 'downloaded';
}

async function uploadToFirebase(blob, filename) {
    if (!firebase || !firebase.storage) {
        throw new Error('Firebase not initialized. Please check your config.js file.');
    }

    const storage = firebase.storage();
    const storageRef = storage.ref();
    const recordingsRef = storageRef.child('recordings/' + filename);

    await recordingsRef.put(blob);
    
    // Get download URL (optional - for notifications)
    const downloadURL = await recordingsRef.getDownloadURL();
    console.log('File uploaded successfully:', downloadURL);
    
    return downloadURL;
}

// Helper function to convert blob to base64
function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

function showStatus(type, message) {
    const statusEl = document.getElementById('status-message');
    statusEl.className = `status-message ${type}`;
    statusEl.textContent = message;
}

function showCompletionScreen() {
    // Clear progress
    localStorage.removeItem('interviewProgress');
    
    document.getElementById('interview-screen').classList.add('hidden');
    document.getElementById('completion-screen').classList.remove('hidden');
}

function startNewSession() {
    currentQuestionIndex = 0;
    conversationHistory = [];
    currentTranscription = '';
    localStorage.removeItem('interviewProgress');
    localStorage.removeItem('conversationHistory');
    document.getElementById('completion-screen').classList.add('hidden');
    document.getElementById('welcome-screen').classList.remove('hidden');
    document.getElementById('resume-btn').style.display = 'none';
}

