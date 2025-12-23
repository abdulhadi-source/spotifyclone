let currentAudio = null; // Track currently playing audio
const play2 = document.querySelector("#play2"); // Ensure the play button is selected
let currfolder;

async function getSongs(folder) {
    try {
        currfolder = folder;
        displayLoader(true); // Start loader animation
        let response = await fetch(`http://127.0.0.1:3000/${currfolder}/`);
        if (!response.ok) throw new Error("Network response was not ok");

        let text = await response.text();
        let div = document.createElement("div");
        div.innerHTML = text;

        let links = div.getElementsByTagName("a");
        let songs = [];

        for (let element of links) {
            if (element.href.endsWith(".mp3")) {
                let songName = element.href.split(`${currfolder}`)[1].replace(".mp3", "").trim();
                songs.push(songName); // Only keep song name
            }
        }
        displayLoader(false); // End loader animation
        return songs;
    } catch (error) {
        displayLoader(false); // End loader animation
        console.error("Fetch error:", error);
        return [];
    }
}

function displayLoader(show) {
    const loader = document.querySelector(".loader");
    if (loader) {
        loader.style.display = show ? "block" : "none";
    }
}

function playMusic(track) {
    try {
        if (currentAudio) {
            currentAudio.pause();
            currentAudio.currentTime = 0;
        }

        currentAudio = new Audio(`/${currfolder}/${track}.mp3`);
        currentAudio.play()
            .then(() => {
                play2.src = "pause.svg";
                document.querySelector(".song-name").textContent = track; // Set song name without ".mp3"
                updateTimeDisplay(); // Initialize time display
            })
            .catch(error => console.error("Audio play error:", error));

        currentAudio.addEventListener("timeupdate", updateProgressBar);
    } catch (error) {
        console.error("Error in playMusic:", error);
    }
}

function updateProgressBar() {
    if (!currentAudio || isNaN(currentAudio.duration)) return;

    const circle = document.querySelector(".circle");
    if (circle) {
        circle.style.left = (currentAudio.currentTime / currentAudio.duration) * 100 + "%";
    }
}

function updateTimeDisplay() {
    if (!currentAudio) return;

    const songDuration = document.querySelector(".song-duration");
    const songName = document.querySelector(".song-name");

    songName.textContent = currentAudio.src.split("/").pop().replace(".mp3", "");

    currentAudio.addEventListener("timeupdate", () => {
        let currentTime = formatTime(currentAudio.currentTime);
        let duration = formatTime(currentAudio.duration);
        songDuration.textContent = `${currentTime} / ${duration}`;
    });
}

async function displayAlbums() {
    try {
        let response = await fetch(`http://127.0.0.1:3000/songs`);
        if (!response.ok) throw new Error("Failed to fetch album data");

        let text = await response.text(); // Corrected usage of .text()
        let div = document.createElement("div");
        div.innerHTML = text;
        let anchors = div.getElementsByTagName("a");
        let cardcontainer = document.querySelector(".card-container");

        let array = Array.from(anchors);
        for (let index = 0; index < array.length; index++) {
            const element = array[index];
            if (element.href.includes("/songs")) {
                let folder = element.href.split("/").slice(-2)[0];
                let albumResponse = await fetch(`http://127.0.0.1:3000/songs/${folder}/info.json`);
                let albumInfo = await albumResponse.json();
                cardcontainer.innerHTML += `
                    <div data-folder="${folder}" class="card">
                        <div class="play">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="black">
                                <path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z"
                                    stroke="black" stroke-width="1.5" stroke-linejoin="round" />
                            </svg>
                        </div>
                        <img style="width: 100%;" src="/songs/${folder}/cover.jpg" alt="">
                        <h2>${albumInfo.tittle}</h2>
                        <p>${albumInfo.description}</p>
                    </div>`;
            }
        }
    } catch (error) {
        console.error("Error in displayAlbums:", error);
    }
}

function formatTime(seconds) {
    if (isNaN(seconds)) return "00:00";
    let mins = Math.floor(seconds / 60);
    let secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function populateSongs(songs) {
    let songList = document.querySelector(".songlist ul");
    if (songList) {
        songList.innerHTML = songs
            .map(song => `<li>${song}</li>`)
            .join("");

        Array.from(songList.getElementsByTagName("li")).forEach(e => {
            e.addEventListener("click", () => {
                let songName = e.textContent.trim();
                playMusic(songName);
            });
        });
    }
}

async function main() {
    displayAlbums();

    const cardContainer = document.querySelector(".card-container");
    cardContainer.addEventListener("click", async (event) => {
        const card = event.target.closest(".card");
        if (card) {
            let folder = card.dataset.folder;
            let songs = await getSongs(`songs/${folder}`);
            populateSongs(songs);
        }
    });

    let songs = await getSongs("songs/ncs");
    populateSongs(songs);

    if (play2) {
        play2.addEventListener("click", () => {
            if (currentAudio && currentAudio.paused) {
                currentAudio.play().catch(error => console.error("Audio play error:", error));
                play2.src = "pause.svg";
            } else if (currentAudio) {
                currentAudio.pause();
                play2.src = "play.svg";
            }
        });
    }

    const seekbar = document.querySelector(".seekbar");
    const circle = document.querySelector(".circle");

    if (seekbar && circle) {
        seekbar.addEventListener("click", (e) => {
            const seekBarWidth = seekbar.getBoundingClientRect().width;
            const clickPosition = e.offsetX;
            const percentage = clickPosition / seekBarWidth;

            if (currentAudio) {
                currentAudio.currentTime = percentage * currentAudio.duration;
            }
            circle.style.left = percentage * 100 + "%";
        });
    }

    document.querySelector(".hamburger").addEventListener("click", () => {
        document.querySelector(".left").style.left = "0";
    });
    document.querySelector(".close").addEventListener("click", () => {
        document.querySelector(".left").style.left = "-120%";
    });

    const previous = document.querySelector("#previous");
    const next = document.querySelector("#next");

    previous.addEventListener("click", () => {
        navigateSongs(-1, songs);
    });

    next.addEventListener("click", () => {
        navigateSongs(1, songs);
    });

    const volumeInput = document.querySelector(".range input");
    if (volumeInput) {
        volumeInput.addEventListener("change", (e) => {
            currentAudio.volume = e.target.value / 100;
        });
    }
    document.querySelector(".volume>img").addEventListener("click", e=>{
        if(e.target.src.includes("volume.svg")){
            e.target.src = e.target.src.replace("volume.svg", "mute.svg")
            currentAudio.volume = e.target.value = 0; 
        }else{
            currentAudio.volume = e.target.value = 10
            e.target.src = e.target.src.replace("mute.svg", "volume.svg")
        }
    })
}

main();
