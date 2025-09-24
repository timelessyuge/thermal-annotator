import React, { useEffect, useState } from "react";
import { Stage, Layer, Rect, Text, Image as KonvaImage } from "react-konva";

function App() {
  // Boxes & pairs
  const [boxes, setBoxes] = useState([]); // [{id,x_min,x_max,y_min,y_max,text,type}]
  const [pairs, setPairs] = useState([]); // [{keyId,valueId,label}]
  const [pendingKeyId, setPendingKeyId] = useState(null);
  const [pendingValueId, setPendingValueId] = useState(null);

  // Image
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imageName, setImageName] = useState(null);
  const [konvaImg, setKonvaImg] = useState(null);
  const [imgNaturalWidth, setImgNaturalWidth] = useState(null);
  const [imgNaturalHeight, setImgNaturalHeight] = useState(null);

  // Drawing
  const [isDrawing, setIsDrawing] = useState(false);
  const [newRect, setNewRect] = useState(null);

  // Input modal
  const [showModal, setShowModal] = useState(false);
  const [modalText, setModalText] = useState("");
  const [modalType, setModalType] = useState("key");
  const [editIndex, setEditIndex] = useState(null);

  // Pair confirmation modal
  const [showPairModal, setShowPairModal] = useState(false);
  const [pairCandidate, setPairCandidate] = useState(null);

  // Preview modal
  const [showPreview, setShowPreview] = useState(false);

  // id generator
  const [nextId, setNextId] = useState(1);
  const genId = () => {
    const id = nextId;
    setNextId(id + 1);
    return id;
  };

  // Stage size
  const stageWidth = 800;
  const stageHeight = 600;

  // Load image
  useEffect(() => {
    if (!uploadedImage) return;
    const img = new window.Image();
    img.src = uploadedImage;
    img.onload = () => {
      setKonvaImg(img);
      setImgNaturalWidth(img.naturalWidth);
      setImgNaturalHeight(img.naturalHeight);
    };
  }, [uploadedImage]);

  // Upload
  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadedImage(URL.createObjectURL(file));
    setImageName(file.name);
    // reset
    setBoxes([]);
    setPairs([]);
    setPendingKeyId(null);
    setPendingValueId(null);
    setNewRect(null);
    setModalText("");
    setShowModal(false);
    setEditIndex(null);
    setNextId(1);
    setShowPairModal(false);
    setPairCandidate(null);
    setShowPreview(false);
  };

  // Mouse
  const handleMouseDown = (e) => {
    if (!uploadedImage) return;
    const pos = e.target.getStage().getPointerPosition();
    setIsDrawing(true);
    setNewRect({ x: pos.x, y: pos.y, width: 0, height: 0 });
  };
  const handleMouseMove = (e) => {
    if (!isDrawing || !newRect) return;
    const pos = e.target.getStage().getPointerPosition();
    setNewRect((r) => ({ ...r, width: pos.x - r.x, height: pos.y - r.y }));
  };
  const handleMouseUp = () => {
    if (!isDrawing || !newRect) return;
    setIsDrawing(false);
    setEditIndex(null);
    setModalType(pendingKeyId ? "value" : "key");
    setShowModal(true);
  };

  // Validation
  const validateInput = (text, type) => {
    if (type === "key" && !/^[A-Z]+[0-9]+$/i.test(text)) {
      alert("Invalid Key: must be like SP4, AR1.");
      return false;
    }
    if (type === "value" && !/^[0-9]+(\.[0-9]+)?$/.test(text)) {
      alert("Invalid Value: must be numeric.");
      return false;
    }
    return true;
  };

  // Modals
  const closeModal = () => {
    setShowModal(false);
    setModalText("");
    setNewRect(null);
    setEditIndex(null);
  };
  const openPairModal = (keyId, valueId) => {
    setPairCandidate({ keyId, valueId });
    setShowPairModal(true);
  };
  const closePairModal = () => {
    setShowPairModal(false);
    setPairCandidate(null);
  };

  // Confirm box
  const confirmBox = () => {
    const text = modalText.toUpperCase();
    if (!validateInput(text, modalType)) return;

    // EDIT
    if (editIndex !== null) {
      const updated = [...boxes];
      const editedId = updated[editIndex].id;
      updated[editIndex] = { ...updated[editIndex], text, type: modalType };
      setBoxes(updated);

      if (modalType === "key") {
        if (pendingValueId) {
          closeModal();
          openPairModal(editedId, pendingValueId);
          return;
        }
        setPendingKeyId(editedId);
      }
      if (modalType === "value" && pendingKeyId) {
        closeModal();
        openPairModal(pendingKeyId, editedId);
        return;
      }
      closeModal();
      return;
    }

    // CREATE
    const x_min = Math.min(newRect.x, newRect.x + newRect.width);
    const x_max = Math.max(newRect.x, newRect.x + newRect.width);
    const y_min = Math.min(newRect.y, newRect.y + newRect.height);
    const y_max = Math.max(newRect.y, newRect.y + newRect.height);
    const id = genId();
    const newBox = { id, x_min, x_max, y_min, y_max, text, type: modalType };
    setBoxes((prev) => [...prev, newBox]);

    if (modalType === "key") {
      if (pendingValueId) {
        closeModal();
        openPairModal(id, pendingValueId);
        return;
      }
      setPendingKeyId(id);
    } else {
      if (pendingKeyId) {
        closeModal();
        openPairModal(pendingKeyId, id);
        return;
      }
      setPendingValueId(id);
    }
    closeModal();
  };

  // Pair confirmation
  const finalizePair = (label) => {
    if (!pairCandidate) return;
    const { keyId, valueId } = pairCandidate;
    setPairs((prev) => [...prev, { keyId, valueId, label }]);
    setPendingKeyId(null);
    setPendingValueId(null);
    closePairModal();
  };

  // Edit
  const handleBoxClick = (box, index) => {
    setEditIndex(index);
    setModalText(box.text);
    setModalType(box.type);
    setShowModal(true);
  };
  const handleDelete = () => {
    if (editIndex === null) return;
    const id = boxes[editIndex].id;
    setBoxes((prev) => prev.filter((_, i) => i !== editIndex));
    setPairs((ps) => ps.filter((p) => p.keyId !== id && p.valueId !== id));
    if (pendingKeyId === id) setPendingKeyId(null);
    if (pendingValueId === id) setPendingValueId(null);
    closeModal();
  };

  // Export JSON
  const buildJSON = () => {
    let scaleX = 1,
      scaleY = 1;
    if (imgNaturalWidth && imgNaturalHeight) {
      scaleX = imgNaturalWidth / stageWidth;
      scaleY = imgNaturalHeight / stageHeight;
    }
    return pairs
      .map((p) => {
        const key = boxes.find((b) => b.id === p.keyId);
        const val = boxes.find((b) => b.id === p.valueId);
        if (!key || !val) return null;
        return {
          img: imageName || "uploaded_image",
          text: [key.text, val.text],
          input: [
            [
              Math.round(key.x_min * scaleX),
              Math.round(key.y_min * scaleY),
              Math.round(key.x_max * scaleX),
              Math.round(key.y_max * scaleY),
            ],
            [
              Math.round(val.x_min * scaleX),
              Math.round(val.y_min * scaleY),
              Math.round(val.x_max * scaleX),
              Math.round(val.y_max * scaleY),
            ],
          ],
          label: p.label,
        };
      })
      .filter(Boolean);
  };
  const handleExport = () => {
    const out = buildJSON();
    const blob = new Blob([JSON.stringify(out, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "annotations.json";
    a.click();
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>Thermal Image Annotator</h1>
      <input type="file" onChange={handleUpload} />
      <button onClick={() => setShowPreview(true)} style={{ marginLeft: 10 }}>
        Preview JSON
      </button>
      <button onClick={handleExport} style={{ marginLeft: 10 }}>
        Download JSON
      </button>

      <Stage
        width={stageWidth}
        height={stageHeight}
        style={{ border: "1px solid #ccc", marginTop: 10 }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <Layer>
          {konvaImg && (
            <KonvaImage image={konvaImg} width={stageWidth} height={stageHeight} />
          )}
          {boxes.map((b, i) => (
            <React.Fragment key={b.id}>
              <Rect
                x={b.x_min}
                y={b.y_min}
                width={b.x_max - b.x_min}
                height={b.y_max - b.y_min}
                stroke={b.type === "key" ? "blue" : "green"}
                onClick={() => handleBoxClick(b, i)}
              />
              <Text
                x={b.x_min + 2}
                y={b.y_min - 15}
                text={b.text}
                fontSize={14}
                fill={b.type === "key" ? "blue" : "green"}
              />
            </React.Fragment>
          ))}
          {newRect && (
            <Rect
              x={newRect.x}
              y={newRect.y}
              width={newRect.width}
              height={newRect.height}
              stroke="red"
              dash={[4, 4]}
            />
          )}
        </Layer>
      </Stage>

      {/* Input Modal */}
      {showModal && (
        <div
          style={{
            position: "absolute",
            top: 100,
            left: 100,
            background: "white",
            padding: 20,
            border: "1px solid #000",
            zIndex: 10,
            minWidth: 380,
          }}
        >
          <div style={{ marginBottom: 10 }}>
            <label>Enter text:&nbsp;</label>
            <input
              value={modalText}
              onChange={(e) => setModalText(e.target.value)}
              style={{ width: 240 }}
            />
          </div>
          <div style={{ marginBottom: 10 }}>
            <label>
              <input
                type="radio"
                name="boxtype"
                value="key"
                checked={modalType === "key"}
                onChange={() => setModalType("key")}
              />
              &nbsp;Key
            </label>
            <label style={{ marginLeft: 16 }}>
              <input
                type="radio"
                name="boxtype"
                value="value"
                checked={modalType === "value"}
                onChange={() => setModalType("value")}
              />
              &nbsp;Value
            </label>
          </div>
          <div>
            <button onClick={confirmBox}>
              {editIndex !== null ? "Update" : "Confirm"}
            </button>
            <button onClick={closeModal} style={{ marginLeft: 10 }}>
              Cancel
            </button>
            {editIndex !== null && (
              <button
                onClick={handleDelete}
                style={{ marginLeft: 10, color: "red" }}
              >
                Delete
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pair Confirmation Modal */}
      {showPairModal && pairCandidate && (
        <div
          style={{
            position: "absolute",
            top: 160,
            left: 140,
            background: "white",
            padding: 20,
            border: "2px solid #000",
            zIndex: 20,
            minWidth: 420,
          }}
        >
          <h3>Confirm Key–Value Pair</h3>
          <div style={{ marginBottom: 12 }}>
            {(() => {
              const key = boxes.find((b) => b.id === pairCandidate.keyId);
              const val = boxes.find((b) => b.id === pairCandidate.valueId);
              return (
                <div>
                  <div><b>Key:</b> {key?.text}</div>
                  <div><b>Value:</b> {val?.text}</div>
                </div>
              );
            })()}
          </div>
          <button onClick={() => finalizePair(1)}>Pair (label=1)</button>
          <button
            onClick={() => finalizePair(0)}
            style={{ marginLeft: 10, color: "orange" }}
          >
            Non-Pair (label=0)
          </button>
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && (
        <div
          style={{
            position: "absolute",
            top: 180,
            left: 100,
            background: "white",
            padding: 20,
            border: "2px solid #000",
            zIndex: 30,
            minWidth: 500,
            maxHeight: 400,
            overflow: "auto",
          }}
        >
          <h3>JSON Preview</h3>
          <pre style={{ fontSize: 12 }}>
            {JSON.stringify(buildJSON(), null, 2)}
          </pre>
          <button onClick={() => setShowPreview(false)} style={{ marginTop: 10 }}>
            Close
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
