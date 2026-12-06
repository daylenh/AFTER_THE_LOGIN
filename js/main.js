// Start up screen

// Start up screen
var startupScreen = document.getElementById("startup-screen");
var desktopScreen = document.getElementById("desktop-screen");
var continueButton = document.getElementById("continue-button");
var loadingText = document.getElementById("loading-text");
var powerScreen = document.getElementById("power-screen");
var powerButton = document.getElementById("power-button");

// Power button
powerButton.addEventListener("click", function() {
    powerButton.disabled = true;
    powerScreen.classList.add("powering-on");
    setTimeout(function() {
        powerScreen.classList.add("hidden");
        startupScreen.classList.remove("hidden");
        loadingText.textContent = "Starting Windows...";
        setTimeout(function() {
            loadingText.textContent = "Windows is ready.";
            continueButton.classList.add("visible");
        }, 8000);
    }, 2000);
});


// Login screen 
var loginScreen = document.getElementById("login-screen");
var loginForm = document.getElementById("login-form");
var loginPassword = document.getElementById("login-password");
var loginError = document.getElementById("login-error");
var systemInfoButton = document.getElementById("system-info-button");
var systemInfo = document.getElementById("system-info");
continueButton.addEventListener("click", function() {
    startupScreen.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    loginPassword.focus();
});
systemInfoButton.addEventListener("click", function() {
    systemInfo.classList.toggle("hidden");
});
loginForm.addEventListener("submit", function(event) {
    event.preventDefault();
    var password = loginPassword.value;
    if (password === "2005") {
        loginError.textContent = "Password accepted!";
        setTimeout(function() {
            loginScreen.classList.add("hidden");
            desktopScreen.classList.remove("hidden");
        }, 700);
    } else {
        loginError.textContent = "Incorrect password. Try again.";
        loginPassword.value = "";
        loginPassword.focus();
    }
});


// Start Menu
var startButton = document.getElementById("start-button");
var startMenu = document.getElementById("start-menu");
startButton.addEventListener("click", function() {
    startMenu.classList.toggle("hidden");

});

document.addEventListener("click", function(event) {
    if (
        !startMenu.contains(event.target) &&
        !startButton.contains(event.target)
    ) {
        startMenu.classList.add("hidden");
    }
});


// Desktop Clock
var clock = document.getElementById("clock");
function updateClock() {
    var currentTime = new Date();
    var hours = currentTime.getHours();
    var minutes = currentTime.getMinutes();
    var period = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    if (hours === 0) {
        hours = 12;
    }
    if (minutes < 10) {
        minutes = "0" + minutes;
    }
    clock.textContent = hours + ":" + minutes + " " + period;
}
updateClock();
setInterval(updateClock, 1000);


// Application Windows
var windowContainer = document.getElementById("window-container");
var taskbarApps = document.getElementById("taskbar-apps");
var openWindows = {};
var applications = {
    documents: {
        title: "My Documents",
        icon: "📁",
        description: "Alex's personal files and documents."
    },
    messenger: {
        title: "MSN Messenger",
        icon: "💬",
        description: "You have no new messages."
    },
    internet: {
        title: "Internet Explorer",
        icon: "🌐",
        description: "Welcome to Internet Explorer."
    },
    recycle: {
        title: "Recycle Bin",
        icon: "🗑️",
        description: "The Recycle Bin is currently empty."
    }
};


// Open an application
function openApplication(appName) {
    var app = applications[appName];

    if (!app) {
        return;
    }
    if (openWindows[appName]) {
        var existingWindow = openWindows[appName].window;
        existingWindow.classList.remove("minimized");
        existingWindow.style.display = "block";
        focusWindow(existingWindow);
        startMenu.classList.add("hidden");
        return;
    }

    var appWindow = document.createElement("div");
    appWindow.className = "app-window";
    appWindow.innerHTML = `
        <div class="window-titlebar">
            <span>${app.icon} ${app.title}</span>
            <button class="window-close">X</button>
        </div>
        <div class="window-content">
            <h2>${app.title}</h2>
            <p>${app.description}</p>
        </div>
    `;

    windowContainer.appendChild(appWindow);
    var taskbarButton = document.createElement("button");
    taskbarButton.className = "taskbar-app-button";
    taskbarButton.textContent = app.icon + " " + app.title;
    taskbarApps.appendChild(taskbarButton);
    openWindows[appName] = {
        window: appWindow,
        taskbarButton: taskbarButton
    };
    var closeButton = appWindow.querySelector(".window-close");
    closeButton.addEventListener("click", function() {
        closeApplication(appName);
    });
    taskbarButton.addEventListener("click", function() {
        if (appWindow.style.display === "none") {
            appWindow.style.display = "block";
            focusWindow(appWindow);
        } else {
            appWindow.style.display = "none";
        }
    });
    makeDraggable(appWindow);
    focusWindow(appWindow);
    startMenu.classList.add("hidden");
}


// Close application
function closeApplication(appName) {
    if (!openWindows[appName]) {
        return;
    }
    openWindows[appName].window.remove();
    openWindows[appName].taskbarButton.remove();
    delete openWindows[appName];
}


// Bring a window to the front
var highestWindow = 10;
function focusWindow(appWindow) {
    highestWindow++;
    appWindow.style.zIndex = highestWindow;

}


// Make windows draggable
function makeDraggable(appWindow) {
    var titlebar = appWindow.querySelector(".window-titlebar");
    var isDragging = false;
    var offsetX = 0;
    var offsetY = 0;
    titlebar.addEventListener("pointerdown", function(event) {
        if (event.target.closest("button")) {
            return;
        }
        isDragging = true;
        var rect = appWindow.getBoundingClientRect();
        offsetX = event.clientX - rect.left;
        offsetY = event.clientY - rect.top;
        titlebar.setPointerCapture(event.pointerId);
        focusWindow(appWindow);
    });
    titlebar.addEventListener("pointermove", function(event) {
        if (!isDragging) {
            return;
        }
        var newX = event.clientX - offsetX;
        var newY = event.clientY - offsetY;
        newX = Math.max(0, Math.min(newX, window.innerWidth - appWindow.offsetWidth));
        newY = Math.max(0, Math.min(newY, window.innerHeight - 80));
        appWindow.style.left = newX + "px";
        appWindow.style.top = newY + "px";

    });
    titlebar.addEventListener("pointerup", function() {
        isDragging = false;

    });
    titlebar.addEventListener("pointercancel", function() {
        isDragging = false;

    });
}

// Desktop icons
var desktopIcons = document.querySelectorAll(".desktop-icon");
desktopIcons.forEach(function(icon) {
    icon.addEventListener("dblclick", function() {
        var appName = icon.dataset.app;
        openApplication(appName);
    });
});

// Start menu
var startItems = document.querySelectorAll(".start-item");
startItems.forEach(function(item) {
    item.addEventListener("click", function() {
        var appName = item.dataset.app;
        openApplication(appName);
    });
}); 