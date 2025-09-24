import React, { useEffect, useState } from "react";
import { Stage, Layer, Rect, Text, Image as KonvaImage } from "react-konva";

function App() {
  const [boxes, setBoxes] = useState([]);
  const [pairs, setPairs] = useState([]);
  const [pendingKeyId, setPendingKeyId] = useState(null);
  const [pendingValueId, setPendingValueId] = useState(null);
  const [pairCandidate, setPairCandidate] = useState(null);

  const [uploadedImage, setUploadedImage] = useState(null);
  const [imageName, setImageName] = useState(null);
  const [konvaImg, setKonvaImg] = useState(null);
  const [imgNaturalWidth, setImgNaturalWidth] = useState(null);
  const [imgNaturalHeight, setImgNaturalHeight] = useState(null);

  const [isDrawing, setIsDrawing] = useState(false);
  const [newRect, setNewRect] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [modalText, setModalText] = useState("");
  const [modalType, setModalType] = useState("key");
  const [editIndex, setEditIndex] = useState(null);

  const [showPairModal, setShowPairModal] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const [nextId, setNextId] = useState(1);
  const genId = () => {
    const id = nextId;
    setNextId(id + 1);
    return id;
  };

  const stageWidth = 800;
  const stageHeight = 600;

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

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadedImage(URL.createObjectURL(file));
    setImageName(file.name);

    setBoxes([]);
    setPairs([]);
    setPendingKeyId(null);
    setPendingValueId(null);
    setPairCandidate(null);
    setNewRect(null);
    setModalText("");
    setShowModal(false);
    setEditIndex(null);
    setNextId(1);
    // ❌ don’t reset showPreview here
  };

  const handleMouseDown = (e) => {
    if (!uploadedImage) return;
    setModalType(pendingKeyId ? "value" : "key");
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
    setShowModal(true);
  };

  const validateInput = (text, type) => {
    if (type === "key" && !/^[A-Z]+[0-9]+$/i.test(text)) {
      alert("Invalid Key: must be like SP4, AR1 (letters+digits).");
      return false;
    }
    if (type === "value" && !/^[0-9]+(\.[0-9]+)?$/.test(text)) {
      alert("Invalid Value: must be numeric (e.g., 27 or 27.2).");
      return false;
    }
    return true;
  };

  const closeModal = () => {
    setShowModal(false);
    setModalText("");
    setNewRect(null);
    setEditIndex(null);
  };

  const saveBoxOnly = () => {
    const text = modalText.toUpperCase();
    if (!validateInput(text, modalType)) return;

    if (editIndex !== null) {
      const updated = [...boxes];
      updated[editIndex] = { ...updated[editIndex], text, type: modalType };
      setBoxes(updated);
      closeModal();
      return;
    }

    const x_min = Math.min(newRect.x, newRect.x + newRect.width);
    const x_max = Math.max(newRect.x, newRect.x + newRect.width);
    const y_min = Math.min(newRect.y, newRect.y + newRect.height);
    const y_max = Math.max(newRect.y, newRect.y + newRect.height);

    const box = { id: genId(), x_min, x_max, y_min, y_max, text, type: modalType };
    setBoxes((b) => [...b, box]);

    if (modalType === "key") {
      if (pendingValueId) {
        setPairCandidate({ keyId: box.id, valueId: pendingValueId });
        setShowPairModal(true);
        setPendingValueId(null);
      } else {
        setPendingKeyId(box.id);
      }
    } else if (modalType === "value") {
      if (pendingKeyId) {
        setPairCandidate({ keyId: pendingKeyId, valueId: box.id });
        setShowPairModal(true);
        setPendingKeyId(null);
      } else {
        setPendingValueId(box.id);
      }
    }

    closeModal();
  };

  const handleBoxClick = (box, index) => {
    setEditIndex(index);
    setModalText(box.text);
    setModalType(box.type);
    setShowModal(true);
  };

  const handleDelete = () => {
    if (editIndex === null) return;
    const box = boxes[editIndex];
    const id = box.id;
    setBoxes((prev) => prev.filter((_, i) => i !== editIndex));
    setPairs((ps) => ps.filter((p) => p.keyId !== id && p.valueId !== id));
    if (pendingKeyId === id) setPendingKeyId(null);
    if (pendingValueId === id) setPendingValueId(null);
    closeModal();
  };

  const finalizePair = (label) => {
    if (!pairCandidate) return;
    const { keyId, valueId } = pairCandidate;
    setPairs((prev) => [...prev, { keyId, valueId, label }]);
    setPendingKeyId(null);
    setPendingValueId(null);
    setPairCandidate(null);
    setShowPairModal(false);
  };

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

    const baseName = imageName
      ? imageName.replace(/\.[^/.]+$/, "")
      : "annotations";
    const fileName = `annotation_${baseName}.json`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>Thermal Image Annotator</h1>
      <input type="file" onChange={handleUpload} />
      <button
        type="button"
        onClick={() => setShowPreview(true)}
        style={{ marginLeft: 10 }}
      >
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

      {showModal && (
        <div
          style={{
            position: "absolute",
            top: 80,
            left: 80,
            background: "white",
            padding: 20,
            border: "1px solid #000",
            zIndex: 50,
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
            <button onClick={saveBoxOnly}>
              {editIndex !== null ? "Update" : "Confirm"}
            </button>
            <button onClick={closeModal} style={{ marginLeft: 10, color: "gray" }}>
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

      {showPairModal && pairCandidate && (
        <div
          style={{
            position: "absolute",
            top: 150,
            left: 150,
            background: "white",
            padding: 20,
            border: "1px solid black",
            zIndex: 60,
          }}
        >
          <h3>Confirm Key–Value Pair</h3>
          <p>
            <b>Key:</b> {boxes.find((b) => b.id === pairCandidate.keyId)?.text}
            <br />
            <b>Value:</b> {boxes.find((b) => b.id === pairCandidate.valueId)?.text}
          </p>
          <button onClick={() => finalizePair(1)}>Pair (label=1)</button>
          <button
            onClick={() => finalizePair(0)}
            style={{ marginLeft: 10, color: "orange" }}
          >
            Non-Pair (label=0)
          </button>
        </div>
      )}

      {showPreview && (
        <div
          style={{
            position: "absolute",
            top: 100,
            left: "60%",
            transform: "translateX(-50%)",
            background: "white",
            padding: 20,
            border: "1px solid #000",
            zIndex: 40,
            maxHeight: "400px",
            overflowY: "auto",
          }}
        >
          <h3>JSON Preview</h3>
          <pre style={{ fontSize: 12 }}>
            {JSON.stringify(buildJSON(), null, 2)}
          </pre>
          <button onClick={() => setShowPreview(false)}>Close</button>
        </div>
      )}
    </div>
  );
}

export default App;
