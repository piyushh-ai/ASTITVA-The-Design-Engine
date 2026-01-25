// Global editor state
let currentTool = "cursor";
let selectedElement = null;
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

let isDrawing = false;
let startX = 0;
let startY = 0;
let currentRect = null;

let isResizing = false;
let resizeCorner = null;
let isRotating = false;
let initialAngle = 0;
let currentRotation = 0;

let elementCounter = 0;

// DOM references
const canvas = document.getElementById("canvas");
const layersList = document.getElementById("layers-list");
const propWidth = document.getElementById("prop-width");
const propHeight = document.getElementById("prop-height");

const propBg = document.getElementById("prop-bg");
const propText = document.getElementById("prop-text");
const propFontSize = document.getElementById("prop-font-size");
const propFontColor = document.getElementById("prop-font-color");
const propRotation = document.getElementById("prop-rotation");
const propOpacity = document.getElementById("prop-opacity");
const opacityValue = document.getElementById("opacity-value");
const bgOpacityInput = document.getElementById("bg-prop-opacity");
const bgOpacityValue = document.getElementById("bg-opacity-value");
const borderToggle = document.getElementById("border-toggle");
const borderWidth = document.getElementById("border-width");
const borderColor = document.getElementById("border-color");

const borderRadius = document.getElementById("border-radius");
const toggleText = document.getElementsByClassName("toggle-text");

// Tool selection logic
function toolSelection() {
  document.getElementById("tool-cursor").onclick = () => {
    currentTool = "cursor";
    canvas.classList.remove("draw-rectangle", "draw-text");
    updateToolbarActive();
  };

  document.getElementById("tool-rect").onclick = () => {
    currentTool = "rectangle";
    canvas.classList.add("draw-rectangle");
    canvas.classList.remove("draw-text");
    updateToolbarActive();
  };

  document.getElementById("tool-text").onclick = () => {
    currentTool = "text";
    canvas.classList.add("draw-text");
    canvas.classList.remove("draw-rectangle");
    updateToolbarActive();
  };
}
toolSelection();

function updateToolbarActive() {
  document.querySelectorAll("#toolbar button").forEach((btn) => {
    btn.classList.remove("active");
  });

  if (currentTool === "cursor") {
    document.getElementById("tool-cursor").classList.add("active");
  } else if (currentTool === "rectangle") {
    document.getElementById("tool-rect").classList.add("active");
  } else if (currentTool === "text") {
    document.getElementById("tool-text").classList.add("active");
  }
}

// Layers panel management
function updateLayersPanel() {
  layersList.innerHTML = "";
  const elements = Array.from(document.querySelectorAll(".element"));
  // console.log(elements);

  const reversed = elements.slice().reverse();
  // console.log(reversed);

  reversed.forEach((el) => {
    const li = document.createElement("li");
    const typeName = el.dataset.type === "rectangle" ? "Rectangle" : "Text";
    li.textContent = `${typeName} (${el.id})`;
    li.dataset.elId = el.id;

    if (el === selectedElement) {
      li.classList.add("active");
    }

    li.onclick = () => {
      const element = document.getElementById(li.dataset.elId);
      if (element) {
        selectElement(element);
      }
    };

    layersList.appendChild(li);
  });
}

document.getElementById("layer-up").onclick = () => {
  if (!selectedElement) return;

  const elements = Array.from(document.querySelectorAll(".element"));
  const currentIndex = elements.indexOf(selectedElement);

  if (currentIndex < elements.length - 1) {
    const nextElement = elements[currentIndex + 1];
    if (nextElement.nextSibling) {
      canvas.insertBefore(selectedElement, nextElement.nextSibling);
    } else {
      canvas.appendChild(selectedElement);
    }
    updateLayersPanel();
    saveToLocalStorage();
  }
};

document.getElementById("layer-down").onclick = () => {
  if (!selectedElement) return;

  const elements = Array.from(document.querySelectorAll(".element"));
  const currentIndex = elements.indexOf(selectedElement);

  if (currentIndex > 0) {
    const prevElement = elements[currentIndex - 1];
    canvas.insertBefore(selectedElement, prevElement);
    updateLayersPanel();
    saveToLocalStorage(); // local storag save
  }
};

// Properties panel sync
function updatePropertiesPanel() {
  if (!selectedElement) {
    propWidth.value = "";
    propHeight.value = "";
    propBg.value = "#999999";

    bgOpacityInput.value = 100;
    bgOpacityValue.textContent = "100%";

    propOpacity.value = 100;
    opacityValue.textContent = "100%";

    propText.value = "";
    propText.disabled = true;

    propFontSize.value = "";
    propFontSize.disabled = true;

    propFontColor.value = "#000000";
    propFontColor.disabled = true;

    propRotation.value = 0;

    // Reset border controls
    borderToggle.checked = false;
    borderWidth.value = 1;
    borderColor.value = "#666666";
    borderRadius.value = 0;

    return;
  }

  // width / height
  propWidth.value = parseInt(selectedElement.style.width) || 0;
  propHeight.value = parseInt(selectedElement.style.height) || 0;

  // background color
  const bgColor = selectedElement.style.backgroundColor || "#999999";
  propBg.value = rgbToHex(bgColor);

  //  background opacity (ONLY from dataset)
  const bgOpacity = selectedElement.dataset.bgOpacity
    ? parseFloat(selectedElement.dataset.bgOpacity)
    : 1;

  const bgOpacityPercent = Math.round(bgOpacity * 100);
  bgOpacityInput.value = bgOpacityPercent;
  bgOpacityValue.textContent = bgOpacityPercent + "%";

  // rotation
  const transform = selectedElement.style.transform || "";
  const rotateMatch = transform.match(/rotate\((-?\d+(?:\.\d+)?)deg\)/);
  const rotation = rotateMatch ? parseFloat(rotateMatch[1]) : 0;
  propRotation.value = Math.round(rotation);

  //  element opacity (ONLY from style.opacity)
  const elOpacity =
    selectedElement.style.opacity !== ""
      ? parseFloat(selectedElement.style.opacity)
      : 1;

  const elOpacityPercent = Math.round(elOpacity * 100);
  propOpacity.value = elOpacityPercent;
  opacityValue.textContent = elOpacityPercent + "%";

  // text-specific properties
  if (selectedElement.dataset.type === "text") {
    propText.value = selectedElement.innerText;
    propText.disabled = false;

    const fontSize = parseInt(selectedElement.style.fontSize) || 16;
    propFontSize.value = fontSize;
    propFontSize.disabled = false;

    const fontColor = selectedElement.style.color || "#000000";
    propFontColor.value = rgbToHex(fontColor);
    propFontColor.disabled = false;
  } else {
    propText.value = "";
    propText.disabled = true;

    propFontSize.value = "";
    propFontSize.disabled = true;

    propFontColor.value = "#000000";
    propFontColor.disabled = true;
  }

  // Update border controls from dataset
  const borderEnabled = selectedElement.dataset.borderEnabled === "true";
  borderToggle.checked = borderEnabled;

  borderWidth.value = selectedElement.dataset.borderWidth || "1";
  borderColor.value = selectedElement.dataset.borderColor || "#666666";
  borderRadius.value = selectedElement.dataset.borderRadius || "0";

  updateRangeFill(bgOpacityInput);
  updateRangeFill(propOpacity);
}
// Utility helpers
function rgbToHex(rgb) {
  if (rgb.startsWith("#")) return rgb;

  const result = rgb.match(/\d+/g);
  if (!result) return "#999999";

  const r = parseInt(result[0]);
  const g = parseInt(result[1]);
  const b = parseInt(result[2]);

  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function hexToRgba(hex, opacity) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

function applyBackgroundColor() {
  if (!selectedElement) return;

  const hex = propBg.value;
  const opacity = bgOpacityInput.value / 100;

  selectedElement.dataset.bgOpacity = opacity;

  // ONLY background color controls bg opacity
  selectedElement.style.backgroundColor = `rgba(
    ${parseInt(hex.slice(1, 3), 16)},
    ${parseInt(hex.slice(3, 5), 16)},
    ${parseInt(hex.slice(5, 7), 16)},
    ${opacity}
  )`;

  bgOpacityValue.textContent = bgOpacityInput.value + "%";
  saveToLocalStorage();
}

function updateRangeFill(range) {
  range.style.setProperty("--fill", range.value + "%");
}

//  New border application functions
function applyBorderStyles() {
  if (!selectedElement) return;

  const enabled = borderToggle.checked;
  const width = borderWidth.value;
  const color = borderColor.value;
  const radius = borderRadius.value;

  // Store in dataset
  selectedElement.dataset.borderEnabled = enabled;
  selectedElement.dataset.borderWidth = width;
  selectedElement.dataset.borderColor = color;
  selectedElement.dataset.borderRadius = radius;

  // Apply border
  if (enabled) {
    selectedElement.style.border = `${width}px solid ${color}`;
  } else {
    selectedElement.style.border = "none";
  }

  // Apply border-radius (independent of border toggle)
  selectedElement.style.borderRadius = `${radius}px`;

  saveToLocalStorage();
}

function propOnInput() {
  propWidth.oninput = () => {
    if (selectedElement) {
      selectedElement.style.width = propWidth.value + "px";
      saveToLocalStorage();
    }
  };

  propHeight.oninput = () => {
    if (selectedElement) {
      selectedElement.style.height = propHeight.value + "px";
      saveToLocalStorage();
    }
  };

  propBg.oninput = () => {
    applyBackgroundColor();
  };

  bgOpacityInput.oninput = () => {
    updateRangeFill(bgOpacityInput);
    applyBackgroundColor();
  };

  propText.oninput = () => {
    if (selectedElement && selectedElement.dataset.type === "text") {
      selectedElement.innerText = propText.value;
      saveToLocalStorage();
    }
  };

propFontSize.oninput = () => {
  if (selectedElement?.dataset.type === "text") {
    const size = parseInt(propFontSize.value);

    selectedElement.style.fontSize = size + "px";

    // 🔥 NOW width + height dono adjust honge
    fitTextBoxToContent(selectedElement);

    selectedElement.dataset.baseFontSize = size;
    selectedElement.dataset.baseWidth = selectedElement.offsetWidth;

    saveToLocalStorage();
    updatePropertiesPanel();
  }
};



  propFontColor.oninput = () => {
    if (selectedElement && selectedElement.dataset.type === "text") {
      selectedElement.style.color = propFontColor.value;
      saveToLocalStorage();
    }
  };

  propOpacity.oninput = () => {
    updateRangeFill(bgOpacityInput);
    updateRangeFill(propOpacity);

    updateRangeFill(propOpacity);

    if (selectedElement) {
      const opacityPercent = parseInt(propOpacity.value);
      selectedElement.style.opacity = opacityPercent / 100;
      opacityValue.textContent = opacityPercent + "%";
      saveToLocalStorage();
    }
  };

  propRotation.oninput = () => {
    if (selectedElement) {
      let value = parseInt(propRotation.value) || 0;
      while (value > 360) value -= 360;
      while (value < -360) value += 360;
      propRotation.value = value;
      applyRotation(selectedElement, value);
      saveToLocalStorage();
    }
  };

  // ✅ Border control event listeners
  borderToggle.onchange = () => {
    applyBorderStyles();
  };

  borderWidth.oninput = () => {
    applyBorderStyles();
  };

  borderColor.oninput = () => {
    applyBorderStyles();
  };

  borderRadius.oninput = () => {
    applyBorderStyles();
  };
}

propOnInput();

function applyRotation(element, degrees) {
  element.style.transform = `rotate(${degrees}deg)`;
  element.dataset.rotation = degrees;
}

// local storage
function saveToLocalStorage() {
  const data = [];
  document.querySelectorAll(".element").forEach((el) => {
    const item = {
      id: el.id,
      type: el.dataset.type,
      left: el.style.left,
      top: el.style.top,
      width: el.style.width,
      height: el.style.height,
      backgroundColor: el.style.backgroundColor || "#999999",
      rotation: el.dataset.rotation || "0",
      backgroundOpacity: el.dataset.bgOpacity || 1,
      opacity: el.style.opacity !== "" ? el.style.opacity : 1,
      // Save border properties
      borderEnabled: el.dataset.borderEnabled || "false",
      borderWidth: el.dataset.borderWidth || "1",
      borderColor: el.dataset.borderColor || "#666666",
      borderRadius: el.dataset.borderRadius || "0",
    };

    if (el.dataset.type === "text") {
      item.text = el.innerText;
      item.fontSize = el.style.fontSize || "16px";
      item.color = el.style.color || "#ffffff";
    }

    data.push(item);
  });
  localStorage.setItem("figmaLayout", JSON.stringify(data));
}

function loadFromLocalStorage() {
  const data = JSON.parse(localStorage.getItem("figmaLayout"));
  if (!data) return;

  data.forEach((item) => {
    const el = document.createElement("div");
    el.classList.add("element");
    el.dataset.type = item.type;
    el.id = item.id;
    el.style.position = "absolute";
    el.style.left = item.left;
    el.style.top = item.top;
    el.style.width = item.width;
    el.style.height = item.height;
    el.style.backgroundColor = item.backgroundColor || "#999999";
    el.dataset.bgOpacity = item.backgroundOpacity || 1;
    //  FIX: Set element opacity separately, not from background opacity
    el.style.opacity = item.opacity !== undefined ? item.opacity : 1;

    const rotation = item.rotation || "0";
    el.dataset.rotation = rotation;
    applyRotation(el, parseFloat(rotation));

    //  Load border properties from localStorage
    el.dataset.borderEnabled = item.borderEnabled || "false";
    el.dataset.borderWidth = item.borderWidth || "1";
    el.dataset.borderColor = item.borderColor || "#666666";
    el.dataset.borderRadius = item.borderRadius || "0";

    // Apply border styles
    if (el.dataset.borderEnabled === "true") {
      el.style.border = `${el.dataset.borderWidth}px solid ${el.dataset.borderColor}`;
    } else {
      el.style.border = "none";
    }
    el.style.borderRadius = `${el.dataset.borderRadius}px`;

    if (item.type === "rectangle") {
      el.classList.add("rectangle");
    } else if (item.type === "text") {
      el.classList.add("text-element");
      el.innerText = item.text || "New Text";
      el.style.fontSize = item.fontSize || "16px";
      el.style.color = item.color || "#ffffff";
      el.contentEditable = "false";
    }

    const match = item.id.match(/\d+/);
    if (match) {
      const num = parseInt(match[0]);
      if (num >= elementCounter) {
        elementCounter = num + 1;
      }
    }

    canvas.appendChild(el);
    attachElementEvents(el);
  });

  updateLayersPanel();
}

// creating elemnt
function createRectangle(x, y, width, height) {
  const rect = document.createElement("div");
  rect.classList.add("element", "rectangle");
  rect.dataset.type = "rectangle";
  rect.id = `rect-${elementCounter++}`;
  rect.style.position = "absolute";
  rect.style.left = x + "px";
  rect.style.top = y + "px";
  rect.style.width = width + "px";
  rect.style.height = height + "px";
  rect.style.backgroundColor = "#999999";
  rect.dataset.rotation = "0";
  rect.dataset.bgOpacity = 1;

  //  Initialize border properties
  rect.dataset.borderEnabled = "false";
  rect.dataset.borderWidth = "1";
  rect.dataset.borderColor = "#666666";
  rect.dataset.borderRadius = "0";
  rect.style.border = "none";
  rect.style.borderRadius = "0px";

  canvas.appendChild(rect);
  attachElementEvents(rect);
  selectElement(rect);
  updateLayersPanel();
  saveToLocalStorage();
  return rect;
}

function createText(x, y) {
  const text = document.createElement("div");
  text.classList.add("element", "text-element");
  text.dataset.type = "text";
  text.id = `text-${elementCounter++}`;
  text.style.position = "absolute";
  text.style.left = x + "px";
  text.style.top = y + "px";
  text.style.fontSize = "16px";
  text.style.color = "#ffffff";
  text.innerText = "New Text";
  text.contentEditable = "false";
  text.dataset.rotation = "0";

  // Initialize border properties for text
  text.dataset.borderEnabled = "false";
  text.dataset.borderWidth = "1";
  text.dataset.borderColor = "#666666";
  text.dataset.borderRadius = "0";
  text.style.border = "none";
  text.style.borderRadius = "0px";

  // Auto-size based on content
  text.style.width = "150px";
text.style.height = "auto";

  canvas.appendChild(text);
  attachElementEvents(text);
  selectElement(text);
  updateLayersPanel();
  saveToLocalStorage();

  // Enable editing immediately
  setTimeout(() => {
    text.contentEditable = "true";
    text.focus();

    // Select all text
    const range = document.createRange();
    range.selectNodeContents(text);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }, 10);

  text.dataset.baseWidth = text.offsetWidth || 100;
text.dataset.baseFontSize = 16;

  return text;
}
function fitTextBoxToContent(el) {
  if (!el || el.dataset.type !== "text") return;

  // reset size to measure natural text size
  el.style.width = "auto";
  el.style.height = "auto";

  const paddingX = 16; // 8px left + right
  const paddingY = 16; // 8px top + bottom

  const newWidth = el.scrollWidth + paddingX;
  const newHeight = el.scrollHeight + paddingY;

  el.style.width = newWidth + "px";
  el.style.height = newHeight + "px";
}




function getElementAtPoint(x, y) {
  const elements = Array.from(document.querySelectorAll(".element"));
  // Reverse to check top-most elements first (higher z-index)
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    const rect = el.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();

    // Adjust for canvas scroll and position
    const elLeft = rect.left - canvasRect.left + canvas.scrollLeft;
    const elTop = rect.top - canvasRect.top + canvas.scrollTop;
    const elRight = elLeft + el.offsetWidth;
    const elBottom = elTop + el.offsetHeight;

    if (x >= elLeft && x <= elRight && y >= elTop && y <= elBottom) {
      return el;
    }
  }
  return null;
}

// slection

function selectElement(el) {
  if (selectedElement === el) return; // Already selected

  if (selectedElement) {
    deselectElement();
  }

  selectedElement = el;
  el.classList.add("selected");

  if (el.dataset.type === "text") {
  el.dataset.baseWidth = el.offsetWidth;
  el.dataset.baseFontSize = parseInt(el.style.fontSize) || 16;
}

  // Add handles
  addResizeHandles(el);
  addRotateHandle(el);

  updatePropertiesPanel();
  updateLayersPanel();
}

function deselectElement() {
  if (!selectedElement) return;

  selectedElement.classList.remove("selected");
  removeHandles(selectedElement);

  // If text element, disable editing
  if (selectedElement.dataset.type === "text") {
    selectedElement.contentEditable = "false";
  }



  selectedElement = null;
  updatePropertiesPanel();
  updateLayersPanel();
}

canvas.addEventListener("mousedown", (e) => {
  if (isResizing || isRotating) return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left + canvas.scrollLeft;
  const y = e.clientY - rect.top + canvas.scrollTop;

  if (currentTool === "rectangle") {
    isDrawing = true;
    startX = x;
    startY = y;

    currentRect = document.createElement("div");
    currentRect.classList.add("element", "rectangle");
    currentRect.style.position = "absolute";
    currentRect.style.left = x + "px";
    currentRect.style.top = y + "px";
    currentRect.style.width = "0px";
    currentRect.style.height = "0px";
    currentRect.style.backgroundColor = "#999999";
    currentRect.style.border = "2px dashed #3b82f6";
    currentRect.style.pointerEvents = "none";
    canvas.appendChild(currentRect);
  } else if (currentTool === "text") {
    const elementAtPoint = getElementAtPoint(x, y);
    console.log(elementAtPoint);

    if (elementAtPoint) {
      createText(x, y);
    } else {
      createText(x, y);
    }

    currentTool = "cursor";
    updateToolbarActive();
    canvas.classList.remove("draw-text");
  } else if (currentTool === "cursor") {
    deselectElement();
  }
});

canvas.addEventListener("mousemove", (e) => {
  if (!isDrawing || !currentRect) return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left + canvas.scrollLeft;
  const y = e.clientY - rect.top + canvas.scrollTop;

  const width = Math.abs(x - startX);
  const height = Math.abs(y - startY);
  const left = Math.min(x, startX);
  const top = Math.min(y, startY);

  currentRect.style.left = left + "px";
  currentRect.style.top = top + "px";
  currentRect.style.width = width + "px";
  currentRect.style.height = height + "px";
});

canvas.addEventListener("mouseup", (e) => {
  if (isDrawing && currentRect) {
    isDrawing = false;

    const width = parseInt(currentRect.style.width);
    const height = parseInt(currentRect.style.height);

    if (width > 5 && height > 5) {
      currentRect.dataset.type = "rectangle";
      currentRect.id = `rect-${elementCounter++}`;
      currentRect.dataset.rotation = "0";
      currentRect.dataset.bgOpacity = 1;

      //  Initialize border properties for newly drawn rectangle
      currentRect.dataset.borderEnabled = "false";
      currentRect.dataset.borderWidth = "1";
      currentRect.dataset.borderColor = "#666666";
      currentRect.dataset.borderRadius = "0";
      currentRect.style.border = "none";
      currentRect.style.borderRadius = "0px";
      currentRect.style.pointerEvents = "auto";

      attachElementEvents(currentRect);
      selectElement(currentRect);
      updateLayersPanel();
      saveToLocalStorage();

      currentTool = "cursor";
      updateToolbarActive();
      canvas.classList.remove("draw-rectangle");
    } else {
      currentRect.remove();
    }

    currentRect = null;
  }
});

function attachElementEvents(el) {
  el.addEventListener("mousedown", (e) => {
    if (currentTool === "rectangle") {
      return;
    }

    if (currentTool === "text") {
      e.preventDefault();
      e.stopPropagation();

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left + canvas.scrollLeft;
      const y = e.clientY - rect.top + canvas.scrollTop;

      createText(x, y);

      currentTool = "cursor";
      updateToolbarActive();
      canvas.classList.remove("draw-text");
      return;
    }

    if (
      e.target.classList.contains("resize-handle") ||
      e.target.classList.contains("rotate-handle")
    ) {
      return;
    }

    if (el.dataset.type === "text" && el.contentEditable === "true") {
      return;
    }

    e.stopPropagation();
    e.preventDefault();

    if (currentTool === "cursor") {
      selectElement(el);

      isDragging = true;
      const rect = canvas.getBoundingClientRect();
      dragOffsetX =
        e.clientX - rect.left - parseInt(el.style.left) + canvas.scrollLeft;
      dragOffsetY =
        e.clientY - rect.top - parseInt(el.style.top) + canvas.scrollTop;
    }
  });

  el.addEventListener("dblclick", (e) => {
    if (el.dataset.type === "text") {
      e.stopPropagation();
      el.contentEditable = "true";
      el.focus();

      const range = document.createRange();
      range.selectNodeContents(el);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  });

  if (el.dataset.type === "text") {
    el.addEventListener("blur", () => {
      el.contentEditable = "false";
      saveToLocalStorage();
    });

    el.addEventListener("input", () => {
      updatePropertiesPanel();
    });
  }
}

//dragging
function dragging() {
  document.addEventListener("mousemove", (e) => {
    if (isDragging && selectedElement && !isResizing && !isRotating) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - dragOffsetX + canvas.scrollLeft;
      const y = e.clientY - rect.top - dragOffsetY + canvas.scrollTop;

      selectedElement.style.left = Math.max(0, x) + "px";
      selectedElement.style.top = Math.max(0, y) + "px";

      updatePropertiesPanel();
    }
  });

  document.addEventListener("mouseup", () => {
    if (isDragging) {
      isDragging = false;
      saveToLocalStorage();
    }
  });
}

dragging();

// Keyboard controls
function keyboard() {
  function isFocusOnInput() {
    const activeElement = document.activeElement;
    if (!activeElement) return false;

    const tagName = activeElement.tagName.toLowerCase();
    const isInput = tagName === "input" || tagName === "textarea";
    const isContentEditable = activeElement.contentEditable === "true";

    return isInput || isContentEditable;
  }

  document.addEventListener("keydown", (e) => {
    if (isFocusOnInput()) {
      return;
    }

    if (e.key === "Delete" || e.key === "Backspace") {
      if (selectedElement) {
        e.preventDefault();
        selectedElement.remove();
        selectedElement = null;
        updatePropertiesPanel();
        updateLayersPanel();
        saveToLocalStorage();
        return;
      }
    }

    if (e.key === "Escape") {
      if (selectedElement && selectedElement.contentEditable === "true") {
        selectedElement.blur();
        return;
      }
      deselectElement();
      return;
    }

    if (!selectedElement) return;

    let moved = false;

    if (e.key === "ArrowLeft") {
      const currentLeft = parseInt(selectedElement.style.left) || 0;
      const newLeft = currentLeft - (e.shiftKey ? 10 : 5);
      selectedElement.style.left = Math.max(0, newLeft) + "px";

      moved = true;
    }

    if (e.key === "ArrowRight") {
      const currentLeft = parseInt(selectedElement.style.left) || 0;
      selectedElement.style.left = currentLeft + (e.shiftKey ? 10 : 5) + "px";
      moved = true;
    }

    if (e.key === "ArrowUp") {
      const currentTop = parseInt(selectedElement.style.top) || 0;
      const newTop = currentTop - (e.shiftKey ? 10 : 5);
      selectedElement.style.top = Math.max(0, newTop) + "px";
      moved = true;
    }

    if (e.key === "ArrowDown") {
      const currentTop = parseInt(selectedElement.style.top) || 0;
      selectedElement.style.top = currentTop + (e.shiftKey ? 10 : 5) + "px";
      moved = true;
    }

    if (moved) {
      e.preventDefault();
      saveToLocalStorage();
      updatePropertiesPanel();
    }
  });
}

keyboard();

// resizing

function addResizeHandles(el) {
  ["tl", "tr", "bl", "br"].forEach((pos) => {
    const h = document.createElement("div");
    h.classList.add("resize-handle", pos);
    el.appendChild(h);

    h.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      startResize(e, el, pos);
    });
  });
}

function startResize(e, el, corner) {
  e.preventDefault();
  isResizing = true;
  resizeCorner = corner;

  const sx = e.clientX;
  const sy = e.clientY;
  const sw = el.offsetWidth;
  const sh = el.offsetHeight;
  const sl = parseInt(el.style.left);
  const st = parseInt(el.style.top);

  function move(ev) {
    if (!isResizing) return;

    const dx = ev.clientX - sx;
    const dy = ev.clientY - sy;

    if (corner === "br") {
      el.style.width = Math.max(10, sw + dx) + "px";
      el.style.height = Math.max(10, sh + dy) + "px";
    } else if (corner === "tl") {
      const newWidth = Math.max(10, sw - dx);
      const newHeight = Math.max(10, sh - dy);
      el.style.width = newWidth + "px";
      el.style.height = newHeight + "px";
      el.style.left = sl + (sw - newWidth) + "px";
      el.style.top = st + (sh - newHeight) + "px";
    } else if (corner === "tr") {
      const newWidth = Math.max(10, sw + dx);
      const newHeight = Math.max(10, sh - dy);
      el.style.width = newWidth + "px";
      el.style.height = newHeight + "px";
      el.style.top = st + (sh - newHeight) + "px";
    } else if (corner === "bl") {
      const newWidth = Math.max(10, sw - dx);
      const newHeight = Math.max(10, sh + dy);
      el.style.width = newWidth + "px";
      el.style.height = newHeight + "px";
      el.style.left = sl + (sw - newWidth) + "px";
    }
    // 🔥 Auto font resize for text elements
if (el.dataset.type === "text") {
  const baseWidth = parseFloat(el.dataset.baseWidth);
  const baseFontSize = parseFloat(el.dataset.baseFontSize);

  if (baseWidth > 0) {
    const scale = el.offsetWidth / baseWidth;
    const newFontSize = Math.max(8, Math.round(baseFontSize * scale));

    el.style.fontSize = newFontSize + "px";
    propFontSize.value = newFontSize;
  }
}


    updatePropertiesPanel();
  }

  function up() {
    isResizing = false;
    resizeCorner = null;
    document.removeEventListener("mousemove", move);
    document.removeEventListener("mouseup", up);
    saveToLocalStorage();
  }

  document.addEventListener("mousemove", move);
  document.addEventListener("mouseup", up);
}

function removeHandles(el) {
  el.querySelectorAll(".resize-handle").forEach((h) => h.remove());
  el.querySelectorAll(".rotate-handle").forEach((h) => h.remove());
}

// rotation

function addRotateHandle(el) {
  const handle = document.createElement("div");
  handle.classList.add("rotate-handle");
  el.appendChild(handle);

  handle.addEventListener("mousedown", (e) => {
    e.stopPropagation();
    e.preventDefault();
    startRotate(e, el);
  });
}

function startRotate(e, el) {
  isRotating = true;

  const rect = el.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const transform = el.style.transform || "";
  const rotateMatch = transform.match(/rotate\((-?\d+(?:\.\d+)?)deg\)/);
  currentRotation = rotateMatch ? parseFloat(rotateMatch[1]) : 0;

  initialAngle =
    Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);

  function move(ev) {
    if (!isRotating) return;

    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const angle =
      Math.atan2(ev.clientY - centerY, ev.clientX - centerX) * (180 / Math.PI);
    const deltaAngle = angle - initialAngle;
    let newRotation = currentRotation + deltaAngle;

    if (ev.shiftKey) {
      newRotation = Math.round(newRotation / 15) * 15;
    }

    while (newRotation > 360) newRotation -= 360;
    while (newRotation < -360) newRotation += 360;

    applyRotation(el, newRotation);
    updatePropertiesPanel();
  }

  function up() {
    isRotating = false;
    document.removeEventListener("mousemove", move);
    document.removeEventListener("mouseup", up);
    saveToLocalStorage();
  }

  document.addEventListener("mousemove", move);
  document.addEventListener("mouseup", up);
}

// export
function designExport() {
  document.getElementById("export-json").onclick = () => {
    const data = [];
    document.querySelectorAll(".element").forEach((el) => {
      const item = {
        id: el.id,
        type: el.dataset.type,
        position: {
          left: parseInt(el.style.left),
          top: parseInt(el.style.top),
        },
        size: {
          width: parseInt(el.style.width),
          height: parseInt(el.style.height),
        },
        backgroundColor: el.style.backgroundColor,
        rotation: el.dataset.rotation || "0",
        opacity: el.style.opacity !== "" ? el.style.opacity : "1",
        //  Include border properties in JSON export
        border: {
          enabled: el.dataset.borderEnabled === "true",
          width: el.dataset.borderWidth || "1",
          color: el.dataset.borderColor || "#666666",
          radius: el.dataset.borderRadius || "0",
        },
      };

      if (el.dataset.type === "text") {
        item.text = el.innerText;
        item.fontSize = el.style.fontSize;
        item.color = el.style.color;
      }

      data.push(item);
    });

    const json = JSON.stringify(data, null, 2);
    downloadFile("design.json", json, "application/json");
  };

  document.getElementById("export-html").onclick = () => {
    let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Exported Design</title>
  <style>
    body {
      margin: 0;
      font-family: Arial, sans-serif;
    }
    .container {
      position: relative;
      width: 100%;
      min-height: 100vh;
      background: #2a2a2a;
    }
    .element {
      position: absolute;
    }
  </style>
</head>
<body>
  <div class="container">
`;

    document.querySelectorAll(".element").forEach((el) => {
      const type = el.dataset.type;
      const rotation = el.dataset.rotation || "0";
      const opacity = el.style.opacity !== "" ? el.style.opacity : "1";

      //  Include border in HTML export
      const borderEnabled = el.dataset.borderEnabled === "true";
      const borderWidth = el.dataset.borderWidth || "1";
      const borderColor = el.dataset.borderColor || "#666666";
      const borderRadius = el.dataset.borderRadius || "0";

      let borderStyle = "";
      if (borderEnabled) {
        borderStyle = `border: ${borderWidth}px solid ${borderColor};`;
      } else {
        borderStyle = "border: none;";
      }

      let styles = `left: ${el.style.left}; top: ${el.style.top}; width: ${el.style.width}; height: ${el.style.height}; background-color: ${el.style.backgroundColor}; transform: rotate(${rotation}deg); opacity: ${opacity}; ${borderStyle} border-radius: ${borderRadius}px;`;

      if (type === "text") {
        styles += ` font-size: ${el.style.fontSize}; color: ${el.style.color}; padding: 8px;`;
        html += `    <div class="element" style="${styles}">${el.innerText}</div>\n`;
      } else {
        html += `    <div class="element" style="${styles}"></div>\n`;
      }
    });

    html += `  </div>
</body>
</html>`;

    downloadFile("design.html", html, "text/html");
  };

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

designExport();

loadFromLocalStorage();
updateToolbarActive();

updateRangeFill(bgOpacityInput);
updateRangeFill(propOpacity);
