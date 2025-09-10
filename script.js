
let wavesurfer;

document.getElementById('audioUpload').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const url = URL.createObjectURL(file);
        if (wavesurfer) {
            wavesurfer.destroy();
        }
        wavesurfer = WaveSurfer.create({
            container: '#waveform',
            waveColor: 'violet',
            progressColor: 'purple',
            height: 128
        });
        wavesurfer.load(url);
    }
});

document.getElementById('playPause').addEventListener('click', function() {
    if (wavesurfer) {
        wavesurfer.playPause();
    }
});

document.getElementById('volume').addEventListener('input', function(e) {
    if (wavesurfer) {
        wavesurfer.setVolume(parseFloat(e.target.value));
    }
});

document.getElementById('trim').addEventListener('click', function() {
    if (wavesurfer) {
        const start = parseFloat(document.getElementById('startTime').value);
        const end = parseFloat(document.getElementById('endTime').value);
        const originalBuffer = wavesurfer.backend.buffer;
        const sampleRate = originalBuffer.sampleRate;
        const startSample = Math.floor(start * sampleRate);
        const endSample = Math.floor(end * sampleRate);
        const trimmedLength = endSample - startSample;
        const trimmedBuffer = wavesurfer.backend.ac.createBuffer(
            originalBuffer.numberOfChannels,
            trimmedLength,
            sampleRate
        );
        for (let i = 0; i < originalBuffer.numberOfChannels; i++) {
            trimmedBuffer.copyToChannel(
                originalBuffer.getChannelData(i).slice(startSample, endSample),
                i
            );
        }
        wavesurfer.loadDecodedBuffer(trimmedBuffer);
    }
});

document.getElementById('download').addEventListener('click', function() {
    if (wavesurfer) {
        const buffer = wavesurfer.backend.buffer;
        const wavData = bufferToWave(buffer, buffer.length);
        const blob = new Blob([wavData], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = 'edited_audio.wav';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
    }
});

function bufferToWave(abuffer, len) {
    const numOfChan = abuffer.numberOfChannels;
    const length = len * numOfChan * 2 + 44;
    const buffer = new ArrayBuffer(length);
    const view = new DataView(buffer);
    const channels = [];
    let i, sample,
        offset = 0,
        pos = 0;

    function setUint16(data) {
        view.setUint16(pos, data, true);
        pos += 2;
    }

    function setUint32(data) {
        view.setUint32(pos, data, true);
        pos += 4;
    }

    setUint32(0x46464952); // "RIFF"
    setUint32(length - 8); // file length - 8
    setUint32(0x45564157); // "WAVE"

    setUint32(0x20746d66); // "fmt " chunk
    setUint32(16); // length = 16
    setUint16(1); // PCM (uncompressed)
    setUint16(numOfChan);
    setUint32(abuffer.sampleRate);
    setUint32(abuffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
    setUint16(numOfChan * 2); // block-align
    setUint16(16); // 16-bit (hardcoded in this demo)

    setUint32(0x61746164); // "data" - chunk
    setUint32(length - pos - 4); // chunk length

    for (i = 0; i < abuffer.numberOfChannels; i++)
        channels.push(abuffer.getChannelData(i));

    while (pos < length) {
        for (i = 0; i < numOfChan; i++) {
            sample = Math.max(-1, Math.min(1, channels[i][offset])); // clamp
            sample = (0.5 + sample * 32767) | 0; // scale to 16-bit signed int
            view.setInt16(pos, sample, true); // write 16-bit sample
            pos += 2;
        }
        offset++; // next source sample
    }

    return buffer;
}
