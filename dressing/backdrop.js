/*
Blur Matrix Backdrop
By Tyson Moll (2021)
*/

// Cell Properties 
{    
    var initMethod = 2; // Determines which method to use when assigning init values
    var behaveMethod = 0; // Behaviour Method
    var neutralValue = 0.5;
    var cells = [[],[]];
    var cellSize = 24; // Cell Size (pixels)
    var numCells = [0,0]
    var shades = 1; // Number of shades? Not used this way presently
    var deadColor; // The colour of a dead cell
    var liveColor; // The colour of a live cell
    var shape = 0;
    var bufferActive = 0;
}

// Canvas Properties
{
    var extents = [0,0]; // Determines the size of the canvas
    var backdropCanvas;
    var autoRun = true; // Whether to automatically advance the cycle
    var autoRunTime = 0; // Last recorded cycle end time
    var fr = 30; // Frame rate
    var autoRunTimeMax = 60;
}

///////////////// PREP & RUNNERS ///////////////////
{
    function setup() {
        CanvasPrep(); // Prepare Canvas
        Initialization(); // Initialization scripts
        UpdateAll();
    }

    function draw() {
        UpdateAll(); // Runs all Update scripts
    }

    function handleVisibilityChange() {
        if (document.hidden) {
            noLoop();
        } else {
            loop();
        }
    }

    /// Toggles the mouse effect on each click
    var mouseBool = false;
    var effectHueShift = Math.random() * 360;
    var lastHueShiftAt = 0;
    var effectNodes = [];
    var nodeLifetime = 10000;
    var lastNodeX = -1;
    var lastNodeY = -1;

    function mousePressed() {
        RecordNodeAtMouse();
    }

    function mouseReleased() {
        mouseBool = !mouseBool;
        effectHueShift = (effectHueShift + 5) % 360;
        ApplyHueShift();
        lastNodeX = -1;
        lastNodeY = -1;
        lastNodeX = -1;
        lastNodeY = -1;
    }

    function mouseDragged() {
        RecordNodeAtMouse();
    }

    function RecordNodeAtMouse() {
        var x = floor(mouseX);
        var y = floor(mouseY);
        if (x < 0 || x >= numCells[0] || y < 0 || y >= numCells[1]) {
            lastNodeX = -1;
            lastNodeY = -1;
            return;
        }
        if (x === lastNodeX && y === lastNodeY) {return;}

        lastNodeX = x;
        lastNodeY = y;
        for (var i = 0; i < effectNodes.length; i++) {
            var node = effectNodes[i];
            if (node.x === x && node.y === y) {
                node.effect = mouseBool;
                node.expiresAt = millis() + nodeLifetime;
                return;
            }
        }

        effectNodes.push({
            x: x,
            y: y,
            effect: mouseBool,
            expiresAt: millis() + nodeLifetime
        });
    }

    /// Setup for Canvas elements
    function CanvasPrep() {
        extents[0] = windowWidth; 
        extents[1] = windowHeight;
        numCells[0] = floor(extents[0] / cellSize);
        numCells[1] = floor(extents[1] / cellSize);
        pixelDensity(1);
        backdropCanvas = createCanvas(numCells[0], numCells[1]);
        backdropCanvas.parent('blurBackground');
        backdropCanvas.position(0, 0);
        backdropCanvas.elt.style.imageRendering = 'pixelated';
        lastHueShiftAt = millis();
        ApplyHueShift();
        ScaleCanvas();
        frameRate(fr);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        if (document.hidden) {noLoop();}
        SetupTextSelection();
    }

    function IsTextRegionAtPoint(x, y) {
        var position = null;
        if (document.caretPositionFromPoint) {
            position = document.caretPositionFromPoint(x, y);
        } else if (document.caretRangeFromPoint) {
            position = document.caretRangeFromPoint(x, y);
        }
        var node = position && (position.offsetNode || position.startContainer);
        return node && node.nodeType === Node.TEXT_NODE;
    }

    function SetupTextSelection() {
        var startedInText = null;
        document.addEventListener('mousedown', function (event) {
            if (event.button !== 0) {return;}

            var target = event.target;
            var editable = target instanceof Element &&
                target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
            startedInText = !!editable || IsTextRegionAtPoint(event.clientX, event.clientY);
            if (!startedInText) {
                var selection = window.getSelection();
                if (selection) {selection.removeAllRanges();}
            }
        }, true);
        document.addEventListener('selectstart', function (event) {
            if (startedInText === false) {event.preventDefault();}
        }, true);
        document.addEventListener('mouseup', function (event) {
            if (event.button === 0) {startedInText = null;}
        }, true);
        window.addEventListener('blur', function () {
            startedInText = null;
        });
    }

    function ScaleCanvas() {
        backdropCanvas.elt.style.width = extents[0] + 'px';
        backdropCanvas.elt.style.height = extents[1] + 'px';
    }

    /// Initialization of canvas elements
    function Initialization() {
        deadColor = color("#bfb9b2"); // The colour of a dead cell
        liveColor = color("#f2ffef"); // The colour of a live cell
        InitializeCells();
    }

    /// Update cycle for canvas elements
    function UpdateAll() {

        if (!autoRun) {return} // Functionality for pausing

        var now = millis();
        var hueSteps = Math.floor((now - lastHueShiftAt) / 4000);
        if (hueSteps > 0) {
            effectHueShift = (effectHueShift + hueSteps) % 360;
            lastHueShiftAt += hueSteps * 4000;
            ApplyHueShift();
        }

        RunActions();
        if (mouseIsPressed) {
            MouseHover();
            ApplyNodes();
        } else {
            ApplyNodes();
            MouseHover();
        }
        Visualize();
    }

    function ApplyHueShift() {
        backdropCanvas.elt.style.filter = "hue-rotate(" + effectHueShift + "deg)";
    }
}

///////////////// CORE METHODS ///////////////////
{
    /// Sets up the cells used in the application
    function InitializeCells() {

        // Determine the number of cells to create based on screen proportions
        numCells[0] = floor(extents[0] / cellSize); 
        numCells[1] = floor(extents[1]/ cellSize);

        bufferActive = 0; // Init
        cells[0] = [];  
        cells[1] = [];

        // Build the array of cells
        for (var i=0; i<numCells[0]; i++) {
            cells[0][i] = [];
            cells[1][i] = [];
            for (var j=0; j<numCells[1]; j++) {

                switch (initMethod) {
                    case 2: // Mid
                    cells[0][i][j] = neutralValue
                    break;

                    case 1: // Random
                        cells[0][i][j] = random()
                    break;

                    case 0: // Dark
                    default:
                        cells[0][i][j] = 0;
                    break;
                }

                cells[1][i][j] = 0; // Preparing a temp array
            }
        }
    }

        /// Determines when cycles are processed
    function RunActions() {
            
        // Check if dx time exceeds wait time
        if (autoRunTimeMax < millis() - autoRunTime) {
            Interact();
            autoRunTime = millis(); // Reset the timer
        }
    }

    /// Mouse Press: inverts a cell at the clicked location
    function MouseHover() {

        // p5 reports mouse coordinates in the scaled canvas's grid units
        var i = floor(mouseX);
        var j = floor(mouseY);

        // Confirm Cell is within space
        if (i >= 0 && i < numCells[0] && j >= 0 && j < numCells[1]) {
            if (mouseBool) {  // Different effect depending on mouse status
                cells[bufferActive][i][j] = 1;
            } else {
                cells[bufferActive][i][j] = 0;
            } 
        }
    }

    function ApplyNodes() {
        var now = millis();
        for (var i = 0; i < effectNodes.length;) {
            var node = effectNodes[i];
            if (now >= node.expiresAt) {
                effectNodes.splice(i, 1);
                continue;
            }
            cells[bufferActive][node.x][node.y] = node.effect ? 1 : 0;
            i++;
        }
    }

    /// Applies Blur Matrix effect to cells on separate buffer, then swaps buffer
    function Interact() {
        for (var i=0; i<numCells[0]; i++) {
            for (var j=0; j<numCells[1]; j++) {
                
                if (behaveMethod == 0) {    // Blur

                    var dist = 2 ;   // Distance from cell for blur matrix calculation
                    var startVal = cells[bufferActive][i][j]; // Cell's current value
                    var neighbour = [startVal,startVal,startVal,startVal]; // array of neighbours
                    
                    // Check Neighbours
                    if ( i < numCells[0] - dist) { // Right
                        neighbour[1] = cells[bufferActive][i+dist][j];} 
                    if (j < numCells[1] - dist) { // Down
                        neighbour[2] = cells[bufferActive][i][j+dist];}
                    if (i > dist) { // Left
                        neighbour[3] = cells[bufferActive][i-dist][j];} 
                    if (j > dist) { // Up
                        neighbour[0] = cells[bufferActive][i][j-dist];} 

                    // Blur matrix result
                    var blurVal = (neighbour[2] + neighbour[1] + neighbour[0] + neighbour[3]) / 4;
                    var ratio = 0.8;
                    var inc = 0.001;    // Ambient blend value change change
                    if (mouseBool) {inc = -0.002;}
                    var dispVal = lerp(cells[bufferActive][i][j], blurVal, ratio);

                    cells[bufferActive][i][j] = Math.min(dispVal + inc, 1);
                }
            }
        }
    }


    /// Draws the cell status to the screen
    function Visualize() {
        clear();
        noStroke();

        for (var i=0; i<numCells[0]; i++) {
            for (var j=0; j<numCells[1]; j++) {
                var c = lerpColor(deadColor, liveColor, cells[bufferActive][i][j]);
                DrawCell(c, i, j);
            }
        }
    }

    function DrawCell(col, i, j) {
        // Draw Cell
        fill(col);
        switch (shape) {
            case 0:
            default:
                square(i, j, 1)
            break;

            case 1: // Circle
                ellipse(i, j, 1.3)
            break;
        }
    }
}

////////////////// HELPERS ///////////////////////////////
{
    /// Refreshes window when resized
    function windowResized() {
        extents[0] = windowWidth;
        extents[1] = windowHeight;
        CopyCellsToNewArraySize();
        resizeCanvas(numCells[0], numCells[1]);
        ScaleCanvas();
    }

    function CopyCellsToNewArraySize() {

        // Determine if larger or smaller
        var cloneCells = [0,0];
        var min = [0,0];
        for (var q=0; q<2; q++) {
            // Remember the old values
            cloneCells[q] = numCells[q]; 
            // Determine the number of cells to create based on screen proportions
            numCells[q] = floor(extents[q] / cellSize); 
            // Build the array of cells, retaining old values where applicable
            min[q] = Math.min(numCells[q],cloneCells[q]);
        }

        // Fill Empty cells
        for (var i=0; i<numCells[0]; i++) {

            if (i>= min[0]) { // Prep empty arrays
                cells[0][i] = [];
                cells[1][i] = [];
            }

            for (var j=0; j<numCells[1]; j++) {

                if (i >= min[0] || j >= min[1]) { // Fill new cells with value
                    cells[0][i][j] = 0;
                    cells[1][i][j] = 0;
                }
            }
        }
    }
}
