// AFTER THE LOGIN - main game logic

var STORAGE_KEY = "afterTheLoginProgress";
var progress = loadProgress();
var clueNotificationTimer;
var endingSequenceStarted = false;
var endingClockFrozen = false;
var endingContactOffline = false;
var endingTimers = [];
var endingToast;
var endingKeyboardBlocker;

var clueDetails = {
    readme: { title: "Read Me.txt", source: "Owner's note" },
    diary: { title: "Diary - October 14", source: "Personal folder" },
    note: { title: "Personal Note", source: "Personal folder" },
    photo: { title: "IMG_1014.jpg", source: "My Pictures" },
    jamie: { title: "Conversation with Jamie", source: "MSN Messenger" },
    sarah: { title: "Conversation with Sarah", source: "MSN Messenger" },
    unknown: { title: "Unknown Contact", source: "MSN Messenger" },
    blog: { title: "Alex's notebook", source: "Internet Explorer" },
    forum: { title: "StationForums.net", source: "Internet Explorer" },
    mystery: { title: "oldstation.net", source: "Internet Explorer" },
    deleted: { title: "Deleted file", source: "Recycle Bin" }
};

// Load saved clue and restored-file progress from the browser.
function loadProgress() {
    try {
        var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved && typeof saved === "object") {
            return {
                clues: Array.isArray(saved.clues) ? saved.clues : [],
                restored: Array.isArray(saved.restored) ? saved.restored : [],
                loggedIn: saved.loggedIn === true,
                deletedClueFile: typeof saved.deletedClueFile === "string" ? saved.deletedClueFile : ""
            };
        }
    } catch (error) {
        console.warn("Could not load saved progress.", error);
    }
    return { clues: [], restored: [], loggedIn: false, deletedClueFile: "" };
}

// Save the current game progress in localStorage.
function saveProgress() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (error) {
        console.warn("Could not save progress.", error);
    }
}

// Record a clue and unlock the ending when all required clues are found.
function discoverClue(clueName) {
    if (progress.clues.indexOf(clueName) !== -1) {
        return;
    }
    progress.clues.push(clueName);
    saveProgress();

    // Let the player know a new discovery was saved.
    showClueNotification(clueName);

    // Keep open guidance windows in sync with newly saved progress.
    if (openWindows.journal) {
        renderClueJournal(openWindows.journal.window);
    }
    if (openWindows.hints) {
        renderHintsWindow(openWindows.hints.window);
    }

    var required = ["readme", "diary", "note", "photo", "jamie", "unknown", "deleted", "mystery"];
    var complete = required.every(
        // Check whether this required clue has already been discovered.
        function(clue) {
            return progress.clues.indexOf(clue) !== -1;
        }
    );
    if (complete && progress.clues.indexOf("finalReady") === -1) {
        progress.clues.push("finalReady");
        saveProgress();
        // Show the unlock notice after adding the final desktop file.
        window.setTimeout(function() {
            openNotice(
                "System",
                "A new file appeared on the desktop.",
                "The desktop may have changed."
            );
            addFinalDesktopIcon();
        }, 500);
    }
}

// Show a short Windows-style notification for a newly discovered clue.
function showClueNotification(clueName) {
    var notification = document.getElementById("clue-notification");
    var clue = clueDetails[clueName];
    notification.textContent = "New clue discovered: " + (clue ? clue.title : "A new detail");
    notification.classList.remove("hidden");

    window.clearTimeout(clueNotificationTimer);
    // Hide the notification without interrupting exploration.
    clueNotificationTimer = window.setTimeout(function() {
        notification.classList.add("hidden");
    }, 4200);
}

var startupScreen = document.getElementById("startup-screen");
var desktopScreen = document.getElementById("desktop-screen");
var continueButton = document.getElementById("continue-button");
var loadingText = document.getElementById("loading-text");
var powerScreen = document.getElementById("power-screen");
var powerButton = document.getElementById("power-button");
var loginScreen = document.getElementById("login-screen");
var loginForm = document.getElementById("login-form");
var loginPassword = document.getElementById("login-password");
var loginError = document.getElementById("login-error");
var systemInfoButton = document.getElementById("system-info-button");
var systemInfo = document.getElementById("system-info");

// Start the computer and transition from its image to the Windows boot screen.
function startComputer() {
    if (powerButton.disabled) {
        return;
    }
    powerButton.disabled = true;
    powerScreen.classList.add("powering-on");
    // Replace the power-screen image with the Windows boot screen.
    window.setTimeout(function() {
        powerScreen.classList.add("hidden");
        startupScreen.classList.remove("hidden");
        loadingText.textContent = "Starting Windows...";
        // Reveal Continue after the boot animation completes.
        window.setTimeout(function() {
            loadingText.textContent = "Windows is ready.";
            continueButton.classList.add("visible");
        }, 8000);
    }, 2000);
}

powerButton.addEventListener("click", startComputer);
// Allow keyboard users to activate the computer's power button.
powerButton.addEventListener("keydown", function(event) {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        startComputer();
    }
});

// Continue from the boot screen to Alex's login screen.
continueButton.addEventListener("click", function() {
    startupScreen.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    loginPassword.focus();
});

// Toggle the computer's system information panel.
systemInfoButton.addEventListener("click", function() {
    systemInfo.classList.toggle("hidden");
});

// Check the login password and show the desktop when it is correct.
loginForm.addEventListener("submit", function(event) {
    event.preventDefault();
    var password = loginPassword.value;
    if (password === "2005") {
        loginError.textContent = "Password accepted!";
        progress.loggedIn = true;
        saveProgress();
        // Finish the login transition and restore the ending icon if unlocked.
        window.setTimeout(function() {
            loginScreen.classList.add("hidden");
            desktopScreen.classList.remove("hidden");
            if (progress.clues.indexOf("finalReady") !== -1) {
                addFinalDesktopIcon();
            }
        }, 700);
    } else {
        loginError.textContent = "Incorrect password. Try again.";
        loginPassword.value = "";
        loginPassword.focus();
    }
});

var startButton = document.getElementById("start-button");
var startMenu = document.getElementById("start-menu");

// Toggle the Start menu without triggering the outside-click handler.
startButton.addEventListener("click", function(event) {
    event.stopPropagation();
    startMenu.classList.toggle("hidden");
});

// Close the Start menu when the player clicks elsewhere.
document.addEventListener("click", function(event) {
    if (!startMenu.contains(event.target) && !startButton.contains(event.target)) {
        startMenu.classList.add("hidden");
    }
});

var clock = document.getElementById("clock");
var clockInterval;

// Display the current time in the taskbar's 12-hour format.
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
clockInterval = window.setInterval(updateClock, 1000);

var windowContainer = document.getElementById("window-container");
var taskbarApps = document.getElementById("taskbar-apps");
var openWindows = {};
var highestWindow = 10;

var applications = {
    documents: { title: "My Documents", icon: "📁" },
    messenger: { title: "MSN Messenger", icon: "💬" },
    internet: { title: "Internet Explorer", icon: "🌐" },
    recycle: { title: "Recycle Bin", icon: "🗑️" },
    hints: { title: "Help and Support", icon: "❔" },
    journal: { title: "Clue Journal", icon: "📓" },
    final: { title: "AFTER_THE_LOGIN.txt", icon: "📄" }
};

// Create an application window or bring its existing window to the front.
function openApplication(appName) {
    if (endingSequenceStarted && appName !== "messenger") {
        return;
    }
    var app = applications[appName];
    if (!app) {
        return;
    }
    if (openWindows[appName]) {
        var record = openWindows[appName];
        record.window.classList.remove("minimized");
        record.window.style.display = "block";
        record.taskbarButton.classList.add("active");
        focusWindow(record.window);
        startMenu.classList.add("hidden");
        return;
    }

    var appWindow = document.createElement("div");
    appWindow.className = "app-window";
    appWindow.dataset.app = appName;
    appWindow.style.width = appName === "messenger" ? "650px" : appName === "internet" ? "720px" :
        appName === "hints" || appName === "journal" ? "460px" : appName === "final" ? "600px" : "560px";
    if (appName === "final") {
        appWindow.classList.add("ending-notepad-window");
    }
    appWindow.innerHTML =
        '<div class="window-titlebar">' +
            '<span>' + app.icon + " " + app.title + '</span>' +
            '<div class="window-controls">' +
                '<button class="window-control window-minimize" type="button" title="Minimize">_</button>' +
                '<button class="window-control window-maximize" type="button" title="Maximize">▢</button>' +
                '<button class="window-control window-close" type="button" title="Close">X</button>' +
            '</div>' +
        '</div>' +
        '<div class="window-content"></div>';

    windowContainer.appendChild(appWindow);

    var taskbarButton = document.createElement("button");
    taskbarButton.className = "taskbar-app-button active";
    taskbarButton.textContent = app.icon + " " + app.title;
    taskbarApps.appendChild(taskbarButton);

    openWindows[appName] = { window: appWindow, taskbarButton: taskbarButton };

    // Close this application and remove its taskbar entry.
    appWindow.querySelector(".window-close").addEventListener("click", function() {
        closeApplication(appName);
    });

    // Hide the window while keeping its taskbar button available.
    appWindow.querySelector(".window-minimize").addEventListener("click", function() {
        appWindow.classList.add("minimized");
        appWindow.style.display = "none";
        taskbarButton.classList.remove("active");
    });

    // Toggle the window between normal and maximized size.
    appWindow.querySelector(".window-maximize").addEventListener("click", function() {
        appWindow.classList.toggle("maximized");
        var maximized = appWindow.classList.contains("maximized");
        appWindow.querySelector(".window-maximize").textContent = maximized ? "❐" : "▢";
    });

    // Restore, minimize, or focus the window from its taskbar button.
    taskbarButton.addEventListener("click", function() {
        if (appWindow.style.display === "none" || appWindow.classList.contains("minimized")) {
            appWindow.classList.remove("minimized");
            appWindow.style.display = "block";
            taskbarButton.classList.add("active");
            focusWindow(appWindow);
        } else if (appWindow === getTopWindow()) {
            appWindow.classList.add("minimized");
            appWindow.style.display = "none";
            taskbarButton.classList.remove("active");
        } else {
            focusWindow(appWindow);
        }
    });

    // Focus the window when the player interacts with it.
    appWindow.addEventListener("pointerdown", function() {
        focusWindow(appWindow);
    });

    makeDraggable(appWindow);
    renderApplication(appName, appWindow);
    focusWindow(appWindow);
    startMenu.classList.add("hidden");
}

// Remove an application window and its taskbar button.
function closeApplication(appName) {
    if (!openWindows[appName]) {
        return;
    }
    openWindows[appName].window.remove();
    openWindows[appName].taskbarButton.remove();
    delete openWindows[appName];
}

// Raise a window and mark its taskbar button active.
function focusWindow(appWindow) {
    highestWindow++;
    appWindow.style.zIndex = highestWindow;
    Object.keys(openWindows).forEach(
        // Clear active styling before marking the focused window.
        function(appName) {
            openWindows[appName].taskbarButton.classList.remove("active");
        }
    );
    var appName = appWindow.dataset.app;
    if (openWindows[appName]) {
        openWindows[appName].taskbarButton.classList.add("active");
    }
}

// Find the visible application window with the highest stacking order.
function getTopWindow() {
    var top = null;
    var topZ = -1;
    document.querySelectorAll(".app-window").forEach(
        // Compare each window's z-index with the current top window.
        function(appWindow) {
            var z = parseInt(appWindow.style.zIndex || "0", 10);
            if (z > topZ) {
                topZ = z;
                top = appWindow;
            }
        }
    );
    return top;
}

// Let the player move an application by dragging its title bar.
function makeDraggable(appWindow) {
    var titlebar = appWindow.querySelector(".window-titlebar");
    var isDragging = false;
    var offsetX = 0;
    var offsetY = 0;

    // Capture the starting pointer offset unless a title-bar button was pressed.
    titlebar.addEventListener("pointerdown", function(event) {
        if (event.target.closest("button") || appWindow.classList.contains("maximized")) {
            return;
        }
        isDragging = true;
        var rect = appWindow.getBoundingClientRect();
        offsetX = event.clientX - rect.left;
        offsetY = event.clientY - rect.top;
        titlebar.setPointerCapture(event.pointerId);
        focusWindow(appWindow);
    });

    // Move the window while keeping it within the screen boundaries.
    titlebar.addEventListener("pointermove", function(event) {
        if (!isDragging) {
            return;
        }
        var newX = Math.max(0, Math.min(event.clientX - offsetX, window.innerWidth - appWindow.offsetWidth));
        var newY = Math.max(0, Math.min(event.clientY - offsetY, window.innerHeight - 80));
        appWindow.style.left = newX + "px";
        appWindow.style.top = newY + "px";
    });

    // Stop dragging when the pointer is released.
    titlebar.addEventListener("pointerup", function() {
        isDragging = false;
    });
    // Stop dragging if the browser cancels the pointer interaction.
    titlebar.addEventListener("pointercancel", function() {
        isDragging = false;
    });
}

var documentPath = ["My Documents"];

// Choose and render the content for the requested application.
function renderApplication(appName, appWindow) {
    if (appName === "documents") {
        renderDocuments(appWindow);
    } else if (appName === "messenger") {
        renderMessenger(appWindow);
    } else if (appName === "internet") {
        renderBrowser(appWindow, "alexs-blog");
    } else if (appName === "recycle") {
        renderRecycleBin(appWindow);
    } else if (appName === "hints") {
        renderHintsWindow(appWindow);
    } else if (appName === "journal") {
        renderClueJournal(appWindow);
    } else if (appName === "final") {
        renderFinalMessage(appWindow);
    }
}

// Choose a non-spoiling hint from the player's actual discovered clues.
function getCurrentHint() {
    var clues = progress.clues;
    var hasPersonalFile = clues.indexOf("diary") !== -1 || clues.indexOf("note") !== -1;
    var hasConversation = clues.indexOf("jamie") !== -1 || clues.indexOf("unknown") !== -1;

    if (!hasPersonalFile) {
        return "I left a few things in My Documents. The Personal folder might be a good place to start.";
    }
    if (hasPersonalFile && !hasConversation) {
        return "I used to talk to people online. See if any of my old MSN conversations are still here.";
    }
    if (hasConversation && clues.indexOf("photo") === -1) {
        return "Some of those messages mention a picture. I think I saved it in My Pictures.";
    }
    if (clues.indexOf("photo") !== -1 && clues.indexOf("mystery") === -1) {
        return "I kept a few pages in Internet Explorer favorites. Maybe one of them explains the station.";
    }
    if (clues.indexOf("mystery") !== -1 && clues.indexOf("deleted") === -1) {
        return "I deleted some things before I left. The Recycle Bin may still have them.";
    }
    if (clues.indexOf("deleted") !== -1) {
        return "I have left notes in a few places. The Clue Journal can help you revisit them.";
    }
    return "Take your time. My Documents, Messenger, Internet Explorer, and the Recycle Bin may each have something useful.";
}

// Render the current hint and provide a direct route to the clue journal.
function renderHintsWindow(appWindow) {
    var content = appWindow.querySelector(".window-content");
    content.className = "window-content guidance-window-content";
    content.innerHTML =
        '<div class="xp-toolbar"><strong>Help and Support</strong><span>Alex\'s computer</span></div>' +
        '<section class="guidance-paper">' +
            '<h2>A small hint</h2>' +
            '<p class="hint-from-alex">"' + escapeHtml(getCurrentHint()) + '"</p>' +
            '<p class="guidance-signoff">— Alex</p>' +
            '<button type="button" class="guidance-journal-button">Open Clue Journal</button>' +
        '</section>';
    // Open the journal without closing the hint window.
    content.querySelector(".guidance-journal-button").addEventListener("click", function() {
        openApplication("journal");
    });
}

// Render discovered clues as a journal the player can use to revisit sources.
function renderClueJournal(appWindow) {
    var content = appWindow.querySelector(".window-content");
    content.className = "window-content guidance-window-content";
    content.innerHTML =
        '<div class="xp-toolbar"><strong>Clue Journal</strong><span>Saved on this computer</span></div>' +
        '<section class="journal-paper">' +
            '<p class="journal-intro">Things I noticed while looking through Alex\'s computer:</p>' +
            '<div class="journal-list"></div>' +
        '</section>';

    var journalList = content.querySelector(".journal-list");
    var discovered = progress.clues.filter(function(clueName) {
        return clueName !== "finalReady";
    });

    if (!discovered.length) {
        journalList.innerHTML = '<p class="journal-empty">Nothing written down yet. Keep looking around.</p>';
        return;
    }

    discovered.forEach(function(clueName) {
        var clue = clueDetails[clueName] || { title: "An unfamiliar detail", source: "Computer" };
        var title = clueName === "deleted" && progress.deletedClueFile ?
            getDeletedFileName(progress.deletedClueFile) : clue.title;
        var row = document.createElement("div");
        row.className = "journal-entry";
        row.innerHTML =
            '<div><strong>' + escapeHtml(title) + '</strong><span>' + escapeHtml(clue.source) + '</span></div>' +
            '<button type="button" class="journal-revisit" data-clue="' + escapeHtml(clueName) + '">Revisit</button>';
        // Reopen the application or file where this clue was found.
        row.querySelector(".journal-revisit").addEventListener("click", function() {
            revisitClue(clueName);
        });
        journalList.appendChild(row);
    });
}

// Reopen a clue's original document, conversation, web page, or deleted file.
function revisitClue(clueName) {
    var documentSources = {
        readme: { folder: ["My Documents"], file: "readme" },
        diary: { folder: ["My Documents", "Personal"], file: "diary" },
        note: { folder: ["My Documents", "Personal"], file: "note" },
        photo: { folder: ["My Documents", "My Pictures"], file: "photo" }
    };

    if (documentSources[clueName]) {
        var source = documentSources[clueName];
        openApplication("documents");
        documentPath = source.folder.slice();
        var documentsWindow = openWindows.documents.window;
        renderDocuments(documentsWindow);
        var entry = getDocumentEntries().filter(function(item) {
            return item.file === source.file;
        })[0];
        if (entry) {
            openDocument(documentsWindow, entry);
        }
    } else if (clueName === "jamie" || clueName === "sarah" || clueName === "unknown") {
        openApplication("messenger");
        openConversation(openWindows.messenger.window.querySelector(".window-content"), clueName);
    } else if (clueName === "blog" || clueName === "forum" || clueName === "mystery") {
        openApplication("internet");
        navigateBrowser(openWindows.internet.window, clueName === "blog" ? "alexs-blog" : clueName, true);
    } else if (clueName === "deleted") {
        var deletedFile = progress.deletedClueFile || "dont-open";
        if (progress.restored.indexOf(deletedFile) !== -1) {
            openApplication("documents");
            documentPath = ["My Documents"];
            var restoredWindow = openWindows.documents.window;
            renderDocuments(restoredWindow);
            var restoredIds = {
                "dont-open": "restored-dont-open",
                message: "restored-message",
                backup: "restored-backup"
            };
            var restoredEntry = getDocumentEntries().filter(function(item) {
                return item.file === restoredIds[deletedFile];
            })[0];
            if (restoredEntry) {
                openDocument(restoredWindow, restoredEntry);
            }
        } else {
            openApplication("recycle");
            openDeletedFile(openWindows.recycle.window, deletedFile);
        }
    }
}

// Return the visible filename associated with a Recycle Bin item ID.
function getDeletedFileName(fileId) {
    var fileNames = {
        "dont-open": "dont_open.txt",
        message: "old_message.txt",
        backup: "IMG_1014_backup.jpg"
    };
    return fileNames[fileId] || "Deleted file";
}

// Render the current folder and attach its navigation and file interactions.
function renderDocuments(appWindow) {
    var content = appWindow.querySelector(".window-content");
    var pathName = documentPath.join(" > ");
    var entries = getDocumentEntries();
    content.innerHTML =
        '<div class="explorer-toolbar">' +
            '<button type="button" class="explorer-back">Back</button>' +
            '<span class="explorer-address">' + escapeHtml(pathName) + '</span>' +
        '</div>' +
        '<div class="explorer-layout">' +
            '<aside class="explorer-sidebar">' +
                '<h3>File and Folder Tasks</h3>' +
                '<button type="button" class="explorer-location" data-location="My Documents">My Documents</button>' +
                '<button type="button" class="explorer-location" data-location="Personal">Personal</button>' +
                '<button type="button" class="explorer-location" data-location="My Pictures">My Pictures</button>' +
            '</aside>' +
            '<div class="file-list"></div>' +
        '</div>';
    var fileList = content.querySelector(".file-list");
    entries.forEach(
        // Create a clickable Explorer item for each folder or file.
        function(entry) {
            var item = document.createElement("button");
            item.type = "button";
            item.className = "file-item";
            item.innerHTML =
                '<span class="file-icon">' + (entry.type === "folder" ? "📁" : entry.type === "photo" ? "🖼️" : "📄") + '</span>' +
                '<span>' + escapeHtml(entry.name) + '</span>';
            // Open a folder or preview a file after a double-click.
            item.addEventListener("dblclick", function() {
                if (entry.type === "folder") {
                    documentPath = [documentPath[0], entry.name];
                    renderDocuments(appWindow);
                } else {
                    openDocument(appWindow, entry);
                }
            });
            fileList.appendChild(item);
        }
    );
    // Navigate to the parent folder.
    content.querySelector(".explorer-back").addEventListener("click", function() {
        if (documentPath.length > 1) {
            documentPath.pop();
            renderDocuments(appWindow);
        }
    });
    // Jump directly to a known My Documents location.
    content.querySelectorAll(".explorer-location").forEach(function(locationButton) {
        // Update the current folder from the selected sidebar shortcut.
        locationButton.addEventListener("click", function() {
            var location = locationButton.dataset.location;
            if (location === "My Documents") {
                documentPath = ["My Documents"];
            } else {
                documentPath = ["My Documents", location];
            }
            renderDocuments(appWindow);
        });
    });
}

// Return the files and folders that belong in the current Explorer location.
function getDocumentEntries() {
    var current = documentPath[documentPath.length - 1];
    if (current === "Personal") {
        return [
            { name: "Diary - October 14.txt", type: "text", file: "diary" },
            { name: "Personal Note.txt", type: "text", file: "note" }
        ];
    }
    if (current === "My Pictures") {
        return [{ name: "IMG_1014.jpg", type: "photo", file: "photo" }];
    }
    var entries = [
        { name: "Personal", type: "folder" },
        { name: "My Pictures", type: "folder" },
        { name: "READ ME FIRST.txt", type: "text", file: "readme-first" },
        { name: "Read Me.txt", type: "text", file: "readme" }
    ];
    var restoredEntries = {
        "dont-open": { name: "dont_open.txt", type: "text", file: "restored-dont-open" },
        "message": { name: "old_message.txt", type: "text", file: "restored-message" },
        "backup": { name: "IMG_1014_backup.jpg", type: "photo", file: "restored-backup" }
    };
    progress.restored.forEach(
        // Add files that have been restored from the Recycle Bin.
        function(fileName) {
            if (restoredEntries[fileName]) {
                entries.push(restoredEntries[fileName]);
            }
        }
    );

    return entries;
}

// Open a text document or image in the My Documents window.
function openDocument(appWindow, entry) {
    var content = appWindow.querySelector(".window-content");
    var text = "";
    if (entry.file === "readme") {
        discoverClue("readme");
        text = "Hey! If you're reading this, welcome to my computer.\n\nI keep forgetting where I put everything, so I made this file to remind myself.\n\nMost of my important stuff is in the Personal folder. Photos are in My Pictures.\n\nI should probably clean this computer up someday.\n\n- Alex";
    } else if (entry.file === "readme-first") {
        text = "Hi,\n\nIf this is your first time using my computer, a quick note:\n\nDouble-click a folder or file to open it. Use the Back button to return to the folder you were in.\n\nMy Documents has my notes and pictures. MSN Messenger has old conversations. Internet Explorer has a few pages I used to visit. The Recycle Bin has things I deleted.\n\nI am trying to make sense of what happened on October 14. Maybe looking through all this will help.\n\n- Alex\nOctober 2005";
    } else if (entry.file === "diary") {
        discoverClue("diary");
        text = "October 14, 2005\n\nJamie says I am imagining things. Maybe I am.\n\nSomeone has been sending me messages that arrive when I am not online. The account name keeps changing, but the words are always the same:\n\n\"You kept the photograph. That means you remember.\"\n\nI went to the old station tonight. There was a light in the waiting room even though it has been closed for years. The person waiting there knew my name.\n\nI am meeting Jamie in the morning. I left a copy of the photograph in My Pictures. I do not think I should keep the original, but I cannot throw it away.\n\nI do not know who I can trust anymore.\n\nThe person outside just";
    } else if (entry.file === "note") {
        discoverClue("note");
        text = "Alex,\n\nThere is a place I never told Jamie about. Not a secret place exactly. A page I keep visiting when I cannot sleep.\n\nIts address is just \"oldstation.net\". I do not remember registering it or anyone giving it to me. I found it in my history, but every time I open it, one page asks whether I remember October 14.\n\nIf I am gone before I can explain, look in the Recycle Bin.\n\nNot all deleted things stay deleted.\n\n- Alex";
    } else if (entry.file === "restored-dont-open") {
        text = "IF YOU FOUND THIS AFTER THE LOGIN:\n\nAlex was not taken. Alex chose to remain where the memory is stored.\n\nThere is no building on 14th Street. There was never a train. The photograph was taken after Alex left the room.\n\nDo not close the computer yet.";
    } else if (entry.file === "restored-message") {
        text = "Old message - 10/14/2005 11:47 PM\n\nUnknown: Jamie will find this eventually.\nUnknown: Tell Alex not to log off.\n\n[Message deleted automatically]";
    } else if (entry.file === "photo") {
        discoverClue("photo");
        content.innerHTML =
            '<div class="xp-toolbar">' +
                '<button type="button" class="photo-back">Back</button>' +
                '<strong>IMG_1014.jpg</strong>' +
            '</div>' +
            '<div class="photo-viewer">' +
                '<img src="assets/images/IMG_1014.jpg" alt="Alex and Jamie outside the abandoned train station">' +
                '<p class="photo-caption">October 14, 2005 - Alex and Jamie outside the old train station</p>' +
            '</div>';
        // Return from the photo viewer to the current folder.
        content.querySelector(".photo-back").addEventListener("click", function() {
            renderDocuments(appWindow);
        });
        return;
    } else if (entry.file === "restored-backup") {
        content.innerHTML =
            '<div class="xp-toolbar">' +
                '<button type="button" class="photo-back">Back</button>' +
                '<strong>IMG_1014_backup.jpg</strong>' +
            '</div>' +
            '<div class="photo-viewer">' +
                '<img src="assets/images/IMG_1014.jpg" alt="Restored backup of Alex and Jamie outside the abandoned train station">' +
                '<p class="photo-caption">Restored backup - the image data may have changed.</p>' +
            '</div>';
        // Return from the restored photo preview to My Documents.
        content.querySelector(".photo-back").addEventListener("click", function() {
            renderDocuments(appWindow);
        });
        return;
    }
    content.innerHTML =
        '<div class="xp-toolbar">' +
            '<button type="button" class="text-back">Back</button>' +
            '<strong>' + escapeHtml(entry.name) + '</strong>' +
        '</div>' +
        '<textarea class="text-viewer" readonly>' + escapeHtml(text) + '</textarea>';
    // Return from the text preview to the current folder.
    content.querySelector(".text-back").addEventListener("click", function() {
        renderDocuments(appWindow);
    });
}

var messengerConversations = {
    jamie: [
        ["10/12/2005 9:14 PM", "Jamie", "Hey. Are you actually meeting someone from the forum?"],
        ["10/12/2005 9:16 PM", "Alex", "I do not know. The messages stopped sounding like a joke."],
        ["10/12/2005 9:18 PM", "Jamie", "If you go to the old station, I am coming with you."]
    ],
    sarah: [
        ["10/09/2005 8:22 PM", "Sarah", "Dinner at 7 tomorrow? I will cancel if you are still sick."],
        ["10/09/2005 8:24 PM", "Alex", "No, dinner is good. I need to get out of here."],
        ["10/09/2005 8:25 PM", "Sarah", "Did you remember to bring Jamie's birthday present?"]
    ],
    unknown: [
        ["10/13/2005 12:03 AM", "Unknown Contact", "Alex. The station is not empty."],
        ["10/13/2005 12:04 AM", "Unknown Contact", "There is someone in room 14 who knows why you left."],
        ["10/14/2005 11:41 PM", "Unknown Contact", "Do not let Jamie find the backup."]
    ]
};

// Build the Messenger contact list and conversation view.
function renderMessenger(appWindow) {
    var content = appWindow.querySelector(".window-content");
    content.className = "window-content messenger-window";
    content.innerHTML =
        '<div class="messenger-toolbar"><strong>MSN Messenger</strong><span>— Alex</span></div>' +
        '<div class="messenger-layout">' +
            '<aside class="messenger-sidebar">' +
                '<div class="messenger-profile"><strong>Alex</strong><span class="contact-status">Online</span></div>' +
                '<h3>Contacts</h3>' +
                '<button type="button" class="contact-item" data-contact="jamie">● Jamie <span class="contact-status">Online</span></button>' +
                '<button type="button" class="contact-item" data-contact="sarah">○ Sarah <span class="contact-status offline">Offline</span></button>' +
                '<button type="button" class="contact-item" data-contact="unknown">' +
                    (endingContactOffline ? "○ Unknown Contact " : "● Unknown Contact ") +
                    '<span class="contact-status' + (endingContactOffline ? " offline" : "") + '">' +
                        (endingContactOffline ? "Offline" : "Online") +
                    '</span>' +
                '</button>' +
            '</aside>' +
            '<div class="chat-view">' +
                '<div class="chat-heading">Select a contact</div>' +
                '<div class="chat-history"><p>Select a conversation.</p></div>' +
            '</div>' +
        '</div>';
    content.querySelectorAll(".contact-item").forEach(
        // Attach a conversation-opening handler to each contact.
        function(button) {
            // Display the selected contact's saved conversation.
            button.addEventListener("click", function() {
                // Highlight the selected contact in the list.
                content.querySelectorAll(".contact-item").forEach(
                    // Remove the previous contact's selected styling.
                    function(item) {
                        item.classList.remove("active");
                    }
                );
                button.classList.add("active");
                openConversation(content, button.dataset.contact);
            });
        }
    );
}

// Display a contact's saved messages and count that conversation as a clue.
function openConversation(content, contactName) {
    var names = { jamie: "Jamie", sarah: "Sarah", unknown: "Unknown Contact" };
    var history = content.querySelector(".chat-history");
    content.querySelector(".chat-heading").textContent = names[contactName] + " - Conversation";
    history.innerHTML = "";
    messengerConversations[contactName].forEach(
        // Render each message with its timestamp and sender.
        function(message) {
            var line = document.createElement("div");
            line.className = "chat-message" + (contactName === "unknown" ? " unknown" : "");
            line.innerHTML =
                '<time>' + escapeHtml(message[0]) + '</time>' +
                '<strong>' + escapeHtml(message[1]) + ':</strong> ' +
                escapeHtml(message[2]);
            history.appendChild(line);
        }
    );
    discoverClue(contactName);
}

var browserHistory = [];
var browserFuture = [];

// Set up the browser toolbar and load the requested fictional website.
function renderBrowser(appWindow, pageName) {
    var content = appWindow.querySelector(".window-content");
    content.className = "window-content";
    content.innerHTML =
        '<div class="browser-toolbar">' +
            '<button type="button" class="browser-back">Back</button>' +
            '<button type="button" class="browser-forward">Forward</button>' +
            '<button type="button" class="browser-home">Home</button>' +
        '</div>' +
        '<div class="browser-address-row">' +
            '<span>Address</span>' +
            '<input type="text" class="browser-address" value="http://www.alex-home.net/" readonly>' +
            '<button type="button" class="browser-go">Go</button>' +
        '</div>' +
        '<div class="browser-page"></div>';
    // Navigate to the previous page in browser history.
    content.querySelector(".browser-back").addEventListener("click", function() {
        if (browserHistory.length > 1) {
            browserFuture.push(browserHistory.pop());
            navigateBrowser(appWindow, browserHistory[browserHistory.length - 1], false);
        }
    });
    // Navigate forward when a page is available in browser history.
    content.querySelector(".browser-forward").addEventListener("click", function() {
        if (browserFuture.length) {
            navigateBrowser(appWindow, browserFuture.pop(), true);
        }
    });
    // Return to Alex's blog, the browser's home page.
    content.querySelector(".browser-home").addEventListener("click", function() {
        navigateBrowser(appWindow, "alexs-blog", true);
    });
    navigateBrowser(appWindow, pageName, true);
}

// Render a fictional browser page, update navigation history, and record its clue.
function navigateBrowser(appWindow, pageName, addHistory) {
    var content = appWindow.querySelector(".window-content");
    var page = content.querySelector(".browser-page");
    var address = content.querySelector(".browser-address");
    if (!page) {
        return;
    }
    if (addHistory) {
        if (browserHistory[browserHistory.length - 1] !== pageName) {
            browserHistory.push(pageName);
        }
        browserFuture = [];
    }
    if (pageName === "alexs-blog") {
        address.value = "http://www.alex-home.net/";
        page.innerHTML =
            '<div class="old-browser">' +
                '<div class="old-browser-header"><h1>Alex&rsquo;s notebook</h1></div>' +
                '<div class="old-browser-body">' +
                    '<article><h2>October 12</h2><p>Jamie thinks I worry too much. Maybe he is right. I keep seeing the same green light at the old station at night.</p></article>' +
                    '<article><h2>October 14</h2><p>There are people who remember places that no longer exist. I think they have been waiting for me.</p></article>' +
                    '<button type="button" class="browser-link" data-page="forum">Visit the old train forum</button>' +
                    '<button type="button" class="browser-link" data-page="oldstation">Open oldstation.net</button>' +
                '</div>' +
            '</div>';
        discoverClue("blog");
    } else if (pageName === "forum") {
        address.value = "http://www.stationforums.net/thread/1014";
        page.innerHTML =
            '<div class="old-browser">' +
                '<div class="old-browser-header"><h1>StationForums.net</h1></div>' +
                '<div class="old-browser-body">' +
                    '<h2>Was Station 14 ever real?</h2>' +
                    '<div class="forum-thread"><strong>nightsignal:</strong><p>The waiting room appears at 11:47. Do not answer anyone who calls from the platform.</p></div>' +
                    '<div class="forum-thread"><strong>alex_2005:</strong><p>I went there last night. Someone left a photograph in room 14.</p></div>' +
                    '<div class="forum-thread"><strong>nightsignal:</strong><p>That is not a photograph. It is a warning.</p></div>' +
                    '<button type="button" class="browser-link" data-page="alexs-blog">Back to Alex&rsquo;s notebook</button>' +
                '</div>' +
            '</div>';
        discoverClue("forum");
    } else if (pageName === "oldstation") {
        address.value = "http://oldstation.net/";
        page.innerHTML =
            '<div class="old-browser mystery-page">' +
                '<div class="old-browser-header"><h1>OLDSTATION.NET</h1></div>' +
                '<div class="old-browser-body">' +
                    '<p>ACCOUNT 2005 / LAST ACTIVITY 11:47 PM</p>' +
                    '<div class="corrupt-line">YOU HAVE ALREADY OPENED THIS PAGE.</div>' +
                    '<div class="corrupt-line">THE PHOTOGRAPH IS NOT WHERE YOU LEFT IT.</div>' +
                    '<div class="corrupt-line">LOOK AFTER THE LOGIN.</div>' +
                    '<button type="button" class="browser-link" data-page="alexs-blog">Return</button>' +
                '</div>' +
            '</div>';
        discoverClue("mystery");
        appWindow.classList.add("glitch-notice");
        // Remove the brief visual glitch after the mystery page appears.
        window.setTimeout(function() {
            appWindow.classList.remove("glitch-notice");
        }, 3000);
    }
    page.querySelectorAll(".browser-link").forEach(
        // Connect each on-page link to its local fictional destination.
        function(link) {
            // Load the destination page when the player follows this link.
            link.addEventListener("click", function() {
                navigateBrowser(appWindow, link.dataset.page, true);
            });
        }
    );
}

// Show deleted files and omit any that have already been restored.
function renderRecycleBin(appWindow) {
    var content = appWindow.querySelector(".window-content");
    content.innerHTML =
        '<div class="explorer-toolbar">' +
            '<button type="button" class="recycle-back">Back</button>' +
            '<span class="explorer-address">Recycle Bin</span>' +
        '</div>' +
        '<div class="recycle-view"><div class="file-list"></div></div>';

    var files = [
        { id: "dont-open", name: "dont_open.txt", icon: "📄" },
        { id: "message", name: "old_message.txt", icon: "📄" },
        { id: "backup", name: "IMG_1014_backup.jpg", icon: "🖼️" }
    ];
    var fileList = content.querySelector(".file-list");
    files.forEach(
        // Build an item only when it remains in the Recycle Bin.
        function(file) {
            if (progress.restored.indexOf(file.id) !== -1) {
                return;
            }
            var button = document.createElement("button");
            button.type = "button";
            button.className = "file-item recycled-file";
            button.dataset.file = file.id;
            button.innerHTML = '<span class="file-icon">' + file.icon + '</span><span>' + file.name + '</span>';
            // Open the deleted file's preview on a double-click.
            button.addEventListener("dblclick", function() {
                openDeletedFile(appWindow, file.id);
            });
            fileList.appendChild(button);
        }
    );

    if (!fileList.children.length) {
        fileList.innerHTML = '<p class="recycle-empty">The Recycle Bin is empty.</p>';
    }
    // Open My Documents from the Recycle Bin toolbar.
    content.querySelector(".recycle-back").addEventListener("click", function() {
        openApplication("documents");
    });
}

// Preview a deleted file and offer to restore it to My Documents.
function openDeletedFile(appWindow, fileName) {
    var content = appWindow.querySelector(".window-content");
    if (!progress.deletedClueFile) {
        progress.deletedClueFile = fileName;
        saveProgress();
    }
    discoverClue("deleted");
    var text = "";
    if (fileName === "dont-open") {
        text = "IF YOU FOUND THIS AFTER THE LOGIN:\n\nAlex was not taken. Alex chose to remain where the memory is stored.\n\nThere is no building on 14th Street. There was never a train. The photograph was taken after Alex left the room.\n\nDo not close the computer yet.";
    } else if (fileName === "message") {
        text = "Old message - 10/14/2005 11:47 PM\n\nUnknown: Jamie will find this eventually.\nUnknown: Tell Alex not to log off.\n\n[Message deleted automatically]";
    } else {
        text = "This file could not be previewed. The photograph appears to have been modified by 14 pixels.";
    }
    content.innerHTML =
        '<div class="xp-toolbar">' +
            '<button type="button" class="deleted-back">Back</button>' +
            '<strong>' + escapeHtml(getDeletedFileName(fileName)) + '</strong>' +
            '<button type="button" class="deleted-restore">Restore</button>' +
        '</div>' +
        '<textarea class="text-viewer" readonly>' + escapeHtml(text) + '</textarea>';

    // Return to the current Recycle Bin listing.
    content.querySelector(".deleted-back").addEventListener("click", function() {
        renderRecycleBin(appWindow);
    });
    // Save the restoration, refresh both Explorer views, and confirm the action.
    content.querySelector(".deleted-restore").addEventListener("click", function() {
        if (progress.restored.indexOf(fileName) === -1) {
            progress.restored.push(fileName);
            saveProgress();
            var documentsWindow = openWindows.documents && openWindows.documents.window;
            if (documentsWindow) {
                documentPath = ["My Documents"];
                renderDocuments(documentsWindow);
            }
            renderRecycleBin(appWindow);
            openNotice("Recycle Bin", "File restored.", "The file is now in My Documents.");
        }
    });
}

// Display a draggable Windows-style notice window.
function openNotice(title, heading, message) {
    var appWindow = document.createElement("div");
    appWindow.className = "app-window";
    appWindow.style.width = "360px";
    appWindow.style.left = "calc(50% - 180px)";
    appWindow.style.top = "160px";
    appWindow.dataset.app = "notice";
    appWindow.innerHTML =
        '<div class="window-titlebar">' +
            '<span>! ' + escapeHtml(title) + '</span>' +
            '<div class="window-controls"><button class="window-control window-close" type="button">X</button></div>' +
        '</div>' +
        '<div class="final-message">' +
            '<h2>' + escapeHtml(heading) + '</h2>' +
            '<p>' + escapeHtml(message) + '</p>' +
        '</div>';
    windowContainer.appendChild(appWindow);
    makeDraggable(appWindow);
    focusWindow(appWindow);
    appWindow.querySelector(".window-close").addEventListener("click", function() {
        appWindow.remove();
    });
}

// Add the ending document icon to the desktop once it becomes available.
function addFinalDesktopIcon() {
    if (document.querySelector('[data-app="final"]')) {
        return;
    }
    var desktopIcons = document.querySelector(".desktop-icons");
    var icon = document.createElement("div");
    icon.className = "desktop-icon";
    icon.dataset.app = "final";
    icon.innerHTML = '<div class="icon-image">⬛</div><span>AFTER_THE_LOGIN.txt</span>';
    icon.addEventListener("dblclick", function() {
        openApplication("final");
    });
    desktopIcons.appendChild(icon);
}

// Render the ending document in the shared XP application and Notepad-style viewer.
function renderFinalMessage(appWindow) {
    var content = appWindow.querySelector(".window-content");
    content.className = "window-content ending-notepad-content";
    content.innerHTML =
        '<div class="ending-notepad-menu">File&nbsp;&nbsp; Edit&nbsp;&nbsp; Format&nbsp;&nbsp; View&nbsp;&nbsp; Help</div>' +
        '<pre class="ending-notepad-text"><span class="ending-typed-text"></span><span class="ending-cursor" aria-hidden="true">▌</span></pre>' +
        '<div class="ending-notepad-status">Ln 1, Col 1</div>';
    startEndingSequence(content.querySelector(".ending-typed-text"));
}

// Schedule an ending step and keep its timer available for cleanup.
function scheduleEndingStep(callback, delay) {
    var timerId = window.setTimeout(function() {
        endingTimers = endingTimers.filter(function(timer) {
            return timer !== timerId;
        });
        callback();
    }, delay);
    endingTimers.push(timerId);
    return timerId;
}

// Remove all pending sequence timers when the ending screen takes over.
function clearEndingTimers() {
    endingTimers.forEach(function(timerId) {
        window.clearTimeout(timerId);
    });
    endingTimers = [];
}

// Prevent keyboard activation of desktop controls once the ending begins.
function blockEndingKeyboard(event) {
    if (!endingSequenceStarted) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
}

// Reveal Alex's exact final message before beginning the last desktop events.
function startEndingSequence(textElement) {
    if (endingSequenceStarted) {
        return;
    }
    endingSequenceStarted = true;
    desktopScreen.classList.add("ending-sequence-active");
    endingKeyboardBlocker = blockEndingKeyboard;
    document.addEventListener("keydown", endingKeyboardBlocker, true);

    var lines = [
        { text: "AFTER THE LOGIN" },
        { text: "Jamie," },
        { text: "If you are reading this, the machine finally forgot me in the right way." },
        { text: "I heard the voice in room 14, but it was not waiting for me. It was waiting for you. Every message I left is a doorway back to the last night I remember: 11:47 PM, October 14, 2005." },
        {
            text: "I did not disappear.",
            pauseAfter: 1500,
            continuation: " I stayed on the other side of the login because someone had to leave the password behind."
        },
        { text: "The photograph is still outside the station. The boy in the dark window is not me anymore." },
        { text: "Do not go looking for me." },
        { text: "Just remember the version of me that was alive before this began.", separator: "\n" },
        { text: "- Alex" },
        { text: "[END OF FILE]" }
    ];

    // Reveal paragraphs one at a time, pausing after the specified sentence.
    function revealLine(index) {
        if (index >= lines.length) {
            scheduleEndingStep(freezeClockAndContinue, 5000);
            return;
        }
        var line = lines[index];
        textElement.appendChild(document.createTextNode((line.separator || (index ? "\n\n" : "")) + line.text));
        if (line.pauseAfter) {
            scheduleEndingStep(function() {
                textElement.appendChild(document.createTextNode(line.continuation));
                scheduleEndingStep(function() {
                    revealLine(index + 1);
                }, 1500);
            }, line.pauseAfter);
            return;
        }
        scheduleEndingStep(function() {
            revealLine(index + 1);
        }, 1500);
    }

    revealLine(0);
}

// Freeze the taskbar clock, briefly flicker the desktop, then alert the player.
function freezeClockAndContinue() {
    if (endingClockFrozen) {
        return;
    }
    endingClockFrozen = true;
    window.clearInterval(clockInterval);
    clock.textContent = "11:47 PM";
    desktopScreen.classList.add("ending-flicker");
    scheduleEndingStep(function() {
        desktopScreen.classList.remove("ending-flicker");
        showEndingNotification();
    }, 1100);
}

// Show the requested MSN-style notification before opening its conversation.
function showEndingNotification() {
    endingToast = document.createElement("div");
    endingToast.className = "ending-toast";
    endingToast.setAttribute("role", "status");
    endingToast.innerHTML =
        '<strong>MSN Messenger</strong>' +
        '<span>Unknown Contact</span>' +
        '<p>Jamie, you shouldn\'t have logged in.</p>';
    desktopScreen.appendChild(endingToast);
    scheduleEndingStep(openEndingConversation, 1000);
    scheduleEndingStep(function() {
        if (endingToast) {
            endingToast.classList.add("ending-toast-hide");
        }
    }, 2800);
}

// Open the existing Messenger application and reveal Unknown Contact's message.
function openEndingConversation() {
    openApplication("messenger");
    var content = openWindows.messenger.window.querySelector(".window-content");
    var unknownContact = content.querySelector('.contact-item[data-contact="unknown"]');
    content.querySelectorAll(".contact-item").forEach(function(contact) {
        contact.classList.remove("active");
    });
    unknownContact.classList.add("active");
    openConversation(content, "unknown");
    var history = content.querySelector(".chat-history");
    var message = document.createElement("div");
    message.className = "chat-message unknown ending-chat-message";
    message.innerHTML =
        '<time>10/14/2005 11:47 PM</time>' +
        '<strong>Unknown Contact:</strong> ' +
        '<span class="ending-chat-text"></span>' +
        '<span class="ending-chat-cursor" aria-hidden="true">▌</span>';
    history.appendChild(message);
    history.scrollTop = history.scrollHeight;
    var response = "You found what Alex left behind. But you weren't supposed to find it.";
    var position = 0;
    var responseElement = message.querySelector(".ending-chat-text");
    function revealResponse() {
        if (position >= response.length) {
            endingContactOffline = true;
            unknownContact.firstChild.nodeValue = "○ Unknown Contact ";
            var status = unknownContact.querySelector(".contact-status");
            status.classList.add("offline");
            status.textContent = "Offline";
            scheduleEndingStep(fadeToFinalScreen, 900);
            return;
        }
        responseElement.textContent += response.charAt(position);
        position += 1;
        history.scrollTop = history.scrollHeight;
        scheduleEndingStep(revealResponse, 50);
    }
    revealResponse();
}

// Fade out the XP desktop and reveal the minimal final title card.
function fadeToFinalScreen() {
    desktopScreen.classList.add("ending-fade-out");
    scheduleEndingStep(showFinalScreen, 2800);
}

// Clean up sequence listeners and timers before showing the final screen.
function showFinalScreen() {
    clearEndingTimers();
    if (endingToast) {
        endingToast.remove();
        endingToast = null;
    }
    if (endingKeyboardBlocker) {
        document.removeEventListener("keydown", endingKeyboardBlocker, true);
        endingKeyboardBlocker = null;
    }
    var finalScreen = document.getElementById("ending-screen");
    finalScreen.classList.remove("hidden");
    window.requestAnimationFrame(function() {
        finalScreen.classList.add("visible");
    });
}

// Escape text before placing it into generated HTML.
function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// Open an app when its desktop icon is double-clicked.
document.querySelectorAll(".desktop-icon").forEach(function(icon) {
    icon.addEventListener("dblclick", function() {
        var appName = icon.dataset.app;
        if (appName) {
            openApplication(appName);
        }
    });
});

// Open an app when its Start menu shortcut is selected.
document.querySelectorAll(".start-item").forEach(function(item) {
    item.addEventListener("click", function() {
        openApplication(item.dataset.app);
    });
});

// Log off and restart buttons
var logOffButton = document.getElementById("log-off-button");
var restartButton = document.getElementById("restart-button");
var hintsButton = document.getElementById("hints-button");
var journalButton = document.getElementById("journal-button");

// Open the guidance window from the taskbar Help shortcut.
hintsButton.addEventListener("click", function() {
    openApplication("hints");
});

// Open the saved clue journal from the taskbar shortcut.
journalButton.addEventListener("click", function() {
    openApplication("journal");
});

// Return to the login screen without clearing saved progress.
logOffButton.addEventListener("click", function() {
    startMenu.classList.add("hidden");
    desktopScreen.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    loginPassword.value = "";
    loginPassword.focus();
});

// Clear saved progress and reload the game after confirmation.
restartButton.addEventListener("click", function() {
    if (endingSequenceStarted) {
        return;
    }
    if (!window.confirm("Clear saved progress and restart AFTER THE LOGIN?")) {
        return;
    }
    localStorage.removeItem(STORAGE_KEY);
    progress = { clues: [], restored: [], loggedIn: false, deletedClueFile: "" };
    window.location.reload();
});