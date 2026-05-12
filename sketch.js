let capture;
let faceMesh;
let faces = [];
let font;

function preload() {
  faceMesh = ml5.faceMesh({ maxFaces: 1, refineLandmarks: true, flipped: true });
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  capture = createCapture(VIDEO);
  capture.size(width * 0.5, height * 0.5);
  capture.hide();
  faceMesh.detectStart(capture, gotFaces);
}

function gotFaces(results) {
  faces = results;
}

function draw() {
  background('#e7c6ff');

  // --- Display camera image centered, 50% size, flipped horizontally ---
  let vidW = width * 0.5;
  let vidH = height * 0.5;
  let vidX = (width - vidW) / 2;
  let vidY = (height - vidH) / 2;

  push();
  translate(vidX + vidW, vidY); // move origin to top-right of video area
  scale(-1, 1);                 // flip horizontally
  image(capture, 0, 0, vidW, vidH);
  pop();

  // --- Draw label text above the video ---
  push();
  fill(60, 30, 80);
  noStroke();
  textAlign(CENTER, BOTTOM);
  textSize(28);
  textStyle(BOLD);
  text('教科123456789', width / 2, vidY - 10);
  pop();

  // --- FaceMesh drawing ---
  if (faces.length > 0) {
    let face = faces[0];
    let kp = face.keypoints;

    // Map keypoint positions into canvas space (mirror + offset)
    function pt(idx) {
      let kpx = kp[idx].x;
      let kpy = kp[idx].y;
      // The capture is flipped; ml5 flipped:true gives us the mirrored coords
      // Map from capture size to canvas video area
      let cx = vidX + (kpx / capture.width) * vidW;
      let cy = vidY + (kpy / capture.height) * vidH;
      return { x: cx, y: cy };
    }

    // ---- BACKGROUND FILL OUTSIDE FACE CONTOUR ----
    // Face oval (silhouette) indices
    const faceOvalIndices = [
      10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
      397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
      172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109
    ];

    // Draw fdf0d5 color to fill OUTSIDE the face contour
    // We do this by drawing the full video area rect, then cutting out the face shape
    push();
    // Draw a colored rectangle over the video
    fill('#fdf0d5');
    noStroke();
    // Use beginShape with EVEN_ODD winding to cut out face shape
    beginShape();
    // Outer rectangle (video bounds)
    vertex(vidX, vidY);
    vertex(vidX + vidW, vidY);
    vertex(vidX + vidW, vidY + vidH);
    vertex(vidX, vidY + vidH);
    endShape(CLOSE);

    // Draw face oval as a "hole" using a separate filled shape on top with the actual image
    // Instead: draw face oval as a clipping mask filled with original image

    // Simpler approach: draw the background color over entire video,
    // then draw the face oval filled with the camera image
    pop();

    // 1. Overlay fdf0d5 rect over entire video area
    push();
    fill('#fdf0d5');
    noStroke();
    rect(vidX, vidY, vidW, vidH);
    pop();

    // 2. Draw camera image clipped to face oval shape
    push();
    // Use drawingContext for clip path
    drawingContext.save();
    drawingContext.beginPath();
    let firstOval = pt(faceOvalIndices[0]);
    drawingContext.moveTo(firstOval.x, firstOval.y);
    for (let i = 1; i < faceOvalIndices.length; i++) {
      let p = pt(faceOvalIndices[i]);
      drawingContext.lineTo(p.x, p.y);
    }
    drawingContext.closePath();
    drawingContext.clip();

    // Redraw camera image inside clip
    translate(vidX + vidW, vidY);
    scale(-1, 1);
    image(capture, 0, 0, vidW, vidH);

    drawingContext.restore();
    pop();

    // ---- OUTER LIP (upper + lower) ----
    const outerLipIndices = [409, 270, 269, 267, 0, 37, 39, 40, 185, 61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291];
    push();
    stroke(255, 0, 0);
    strokeWeight(1);
    noFill();
    for (let i = 0; i < outerLipIndices.length - 1; i++) {
      let a = pt(outerLipIndices[i]);
      let b = pt(outerLipIndices[i + 1]);
      line(a.x, a.y, b.x, b.y);
    }
    // close the loop
    let lipFirst = pt(outerLipIndices[0]);
    let lipLast = pt(outerLipIndices[outerLipIndices.length - 1]);
    line(lipLast.x, lipLast.y, lipFirst.x, lipFirst.y);
    pop();

    // ---- INNER LIP ----
    const innerLipIndices = [76, 77, 90, 180, 85, 16, 315, 404, 320, 307, 306, 408, 304, 303, 302, 11, 72, 73, 74, 184];
    push();
    stroke(255, 0, 0);
    strokeWeight(1);
    noFill();
    for (let i = 0; i < innerLipIndices.length - 1; i++) {
      let a = pt(innerLipIndices[i]);
      let b = pt(innerLipIndices[i + 1]);
      line(a.x, a.y, b.x, b.y);
    }
    let innerFirst = pt(innerLipIndices[0]);
    let innerLast = pt(innerLipIndices[innerLipIndices.length - 1]);
    line(innerLast.x, innerLast.y, innerFirst.x, innerFirst.y);
    pop();

    // ---- RIGHT EYE ----
    // Outer ring (247)
    const rightEyeOuter = [
      226, 247, 30, 29, 27, 28, 56, 190,
      243, 112, 26, 22, 23, 24, 110, 25
    ];
    push();
    stroke(50, 50, 60);
    strokeWeight(15);
    noFill();
    for (let i = 0; i < rightEyeOuter.length - 1; i++) {
      let a = pt(rightEyeOuter[i]);
      let b = pt(rightEyeOuter[i + 1]);
      line(a.x, a.y, b.x, b.y);
    }
    let reOFirst = pt(rightEyeOuter[0]);
    let reOLast = pt(rightEyeOuter[rightEyeOuter.length - 1]);
    line(reOLast.x, reOLast.y, reOFirst.x, reOFirst.y);
    pop();

    // Inner ring (246)
    const rightEyeInner = [
      33, 246, 161, 160, 159, 158, 157, 173,
      133, 155, 154, 153, 145, 144, 163, 7
    ];
    push();
    stroke(50, 50, 60);
    strokeWeight(15);
    noFill();
    for (let i = 0; i < rightEyeInner.length - 1; i++) {
      let a = pt(rightEyeInner[i]);
      let b = pt(rightEyeInner[i + 1]);
      line(a.x, a.y, b.x, b.y);
    }
    let reIFirst = pt(rightEyeInner[0]);
    let reILast = pt(rightEyeInner[rightEyeInner.length - 1]);
    line(reILast.x, reILast.y, reIFirst.x, reIFirst.y);
    pop();

    // ---- LEFT EYE ----
    // Outer ring (467)
    const leftEyeOuter = [
      446, 467, 260, 259, 257, 258, 286, 414,
      463, 341, 256, 252, 253, 254, 339, 255
    ];
    push();
    stroke(50, 50, 60);
    strokeWeight(15);
    noFill();
    for (let i = 0; i < leftEyeOuter.length - 1; i++) {
      let a = pt(leftEyeOuter[i]);
      let b = pt(leftEyeOuter[i + 1]);
      line(a.x, a.y, b.x, b.y);
    }
    let leOFirst = pt(leftEyeOuter[0]);
    let leOLast = pt(leftEyeOuter[leftEyeOuter.length - 1]);
    line(leOLast.x, leOLast.y, leOFirst.x, leOFirst.y);
    pop();

    // Inner ring (466)
    const leftEyeInner = [
      263, 466, 388, 387, 386, 385, 384, 398,
      362, 382, 381, 380, 374, 373, 390, 249
    ];
    push();
    stroke(50, 50, 60);
    strokeWeight(15);
    noFill();
    for (let i = 0; i < leftEyeInner.length - 1; i++) {
      let a = pt(leftEyeInner[i]);
      let b = pt(leftEyeInner[i + 1]);
      line(a.x, a.y, b.x, b.y);
    }
    let leIFirst = pt(leftEyeInner[0]);
    let leILast = pt(leftEyeInner[leftEyeInner.length - 1]);
    line(leILast.x, leILast.y, leIFirst.x, leIFirst.y);
    pop();

    // ---- FACE CONTOUR (fluorescent blue) ----
    push();
    stroke(0, 220, 255); // fluorescent cyan-blue
    strokeWeight(2);
    noFill();
    for (let i = 0; i < faceOvalIndices.length - 1; i++) {
      let a = pt(faceOvalIndices[i]);
      let b = pt(faceOvalIndices[i + 1]);
      line(a.x, a.y, b.x, b.y);
    }
    let fFirst = pt(faceOvalIndices[0]);
    let fLast = pt(faceOvalIndices[faceOvalIndices.length - 1]);
    line(fLast.x, fLast.y, fFirst.x, fFirst.y);
    pop();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (capture) {
    capture.size(width * 0.5, height * 0.5);
  }
}