document.addEventListener('DOMContentLoaded', async () => {
    let songVolume = 0.5;
    let howler;
    let analyser, bufferLength, dataArray, animationFrame;

    let songs = [];
    let currentSongIndex = null;
    let radios = [];
    let currentRadioIndex = null;

    const canvas = document.getElementById('equalizer');
    const ctx = canvas.getContext('2d');

    const pause = document.getElementById('pause');
    const nextSong = document.getElementById('next-song');
    const prevSong = document.getElementById('prev-song');

    const progressBar = document.getElementById('progress-bar');
    const currentTimeEl = document.getElementById('current-time');
    const totalTimeEl = document.getElementById('total-time');

    const volumeSlider = document.getElementById('volume-slider');

    // Funciones de carga y renderizado
    async function loadSongs() {
        const response = await fetch('../json/songs.json');
        songs = await response.json();

        renderList('song-list', songs, renderSongItem, playSong);
    }

    async function loadRadios() {
        const response = await fetch('../json/radio_stations.json');
        radios = await response.json();

        renderList('radio-list', radios, renderRadioItem, playRadio);
    }

    function renderList(containerId, items, renderItem, onClick) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';

        items.forEach((item, index) => {
            const element = document.createElement('div');
            element.className = `
                group flex items-center justify-between gap-4 p-3 rounded-lg cursor-pointer
                hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200
            `;
            element.innerHTML = renderItem(item, index);
            element.addEventListener('click', () => onClick(index));
            container.appendChild(element);
        });
    }

    function renderSongItem(song) {
        return `
            <div class="flex items-center gap-3">
                <img src="${song.cover}" alt="${song.titulo}" 
                     class="w-12 h-12 object-cover rounded-md shadow-sm group-hover:scale-105 transition-transform duration-200">
                <div>
                    <h3 class="text-sm font-semibold text-white dark:text-gray-100 group-hover:text-black">
                        ${song.titulo}
                    </h3>
                    <p class="text-xs text-gray-400 group-hover:text-gray-600">${song.artista}</p>
                </div>
            </div>
            <div class="text-xs text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300">
                ${song.duracion}
            </div>
        `;
    }

    function renderRadioItem(radio) {
        return `
            <div class="flex items-center gap-3">
                <img src="${radio.logo}" alt="${radio.name}" 
                     class="w-12 h-12 object-cover rounded-md shadow-sm group-hover:scale-105 transition-transform duration-200">
                <div>
                    <h3 class="text-sm font-semibold text-white dark:text-gray-100 group-hover:text-black">
                        ${radio.name}
                    </h3>
                </div>
            </div>
        `;
    }

    // Funciones de reproducción
    function stopAll() {
        if (howler) howler.stop();
        howler = null;
        currentSongIndex = null;

        if (currentRadioIndex !== null) {
            currentRadio.stop();
            currentRadio = null;
            currentRadioIndex = null;
        }
    }

    function playSong(index) {
        stopAll(); 
        const song = songs[index];
        currentSongIndex = index;

        pause.innerHTML = '<i class="fa-solid fa-pause"></i>';
        progressBar.parentNode.style.display = 'flex'; 
        nextSong.style.display = 'block';
        prevSong.style.display = 'block';
        canvas.parentNode.style.display = 'flex';

        howler = new Howl({
            src: [song.src],
            volume: songVolume,
            onplay: () => {
                showCurrentSong(song);
                loadEqualizer();
                updateProgress();
            }
        });

        howler.play();
    }

    function playRadio(index) {
        stopAll(); 
        const radio = radios[index];
        currentRadioIndex = index;

        pause.innerHTML = '<i class="fa-solid fa-pause"></i>';
        progressBar.parentNode.style.display = 'none'; 
        nextSong.style.display = 'none';
        prevSong.style.display = 'none';
        canvas.parentNode.style.display = 'none';

        currentRadio = new Howl({
            src: [radio.src],
            html5: true,
            volume: songVolume,
            onplay: () => {
                showCurrentRadio(radio);
            }
        });

        currentRadio.play();
    }

    function showCurrentSong(song) {
        const img = document.getElementById('song-image');
        const placeholder = document.getElementById('song-placeholder');

        if (song.cover) {
            img.src = song.cover;
            img.classList.remove('hidden');
            placeholder.classList.add('hidden');
        } else {
            img.src = '';
            img.classList.add('hidden');
            placeholder.classList.remove('hidden');
        }

        document.getElementById('artist-name').textContent = song.artista;
        document.getElementById('song-name').textContent = song.titulo;
    }

    function showCurrentRadio(radio) {
        const img = document.getElementById('song-image');
        const placeholder = document.getElementById('song-placeholder');

        if (radio.logo) {
            img.src = radio.logo;
            img.classList.remove('hidden');
            placeholder.classList.add('hidden');
        } else {
            img.src = '';
            img.classList.add('hidden');
            placeholder.classList.remove('hidden');
        }

        document.getElementById('artist-name').textContent = radio.name;
        document.getElementById('song-name').textContent = 'Radio';
    }


    // Controles de reproducción
    pause.addEventListener('click', () => {
        const player = currentRadio || howler;
        if (!player) {
            if (songs.length > 0) playSong(0);
            return;
        }

        if (player.playing()) {
            player.pause();
            pause.innerHTML = '<i class="fa-solid fa-play"></i>';
        } else {
            player.play();
            pause.innerHTML = '<i class="fa-solid fa-pause"></i>';
        }
    });

    nextSong.addEventListener('click', () => {
        if (currentSongIndex !== null) {
            const nextIndex = (currentSongIndex + 1) % songs.length;
            playSong(nextIndex);
        } else if (currentRadioIndex !== null) {
            const nextIndex = (currentRadioIndex + 1) % radios.length;
            playRadio(nextIndex);
        }
    });

    prevSong.addEventListener('click', () => {
        if (currentSongIndex !== null) {
            const prevIndex = (currentSongIndex - 1 + songs.length) % songs.length;
            playSong(prevIndex);
        } else if (currentRadioIndex !== null) {
            const prevIndex = (currentRadioIndex - 1 + radios.length) % radios.length;
            playRadio(prevIndex);
        }
    });


    songVolume = parseFloat(volumeSlider.value);

    volumeSlider.addEventListener('input', () => {
        songVolume = parseFloat(volumeSlider.value);

        if (howler) howler.volume(songVolume);
        if (currentRadio) currentRadio.volume(songVolume);
    });


    // ------------------------
    // Ecualizador
    // ------------------------
    function loadEqualizer() {
        if (!analyser) {
            analyser = Howler.ctx.createAnalyser();
            analyser.fftSize = 256;
            bufferLength = analyser.frequencyBinCount;
            dataArray = new Uint8Array(bufferLength);

            Howler.masterGain.connect(analyser);
            analyser.connect(Howler.ctx.destination);
        }

        animateEqualizer();
    }

    function animateEqualizer() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (analyser) {
            analyser.getByteFrequencyData(dataArray);

            const barCount = 64;
            const step = Math.floor(dataArray.length / barCount);
            const barWidth = canvas.width / barCount;

            for (let i = 0; i < barCount; i++) {
                const value = dataArray[i * step];
                const barHeight = (value / 255) * canvas.height;

                ctx.fillStyle = 'blue';
                ctx.fillRect(i * barWidth, canvas.height - barHeight, barWidth - 2, barHeight);
            }
        }

        animationFrame = requestAnimationFrame(animateEqualizer);
    }

    // Barra de progreso
    function formatTime(seconds) {
        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60).toString().padStart(2, '0');
        return `${min}:${sec}`;
    }

    function updateProgress() {
        if (!howler) return;

        const seek = howler.seek();
        const duration = howler.duration();

        currentTimeEl.textContent = formatTime(seek);
        totalTimeEl.textContent = formatTime(duration);

        progressBar.value = (seek / duration) * 100;

        requestAnimationFrame(updateProgress);
    }

    progressBar.addEventListener('input', () => {
        if (!howler) return;
        const duration = howler.duration();
        const seekTime = (progressBar.value / 100) * duration;
        howler.seek(seekTime);
        updateProgress();
    });

    // Inicialización
    await loadSongs();
    await loadRadios();

});
