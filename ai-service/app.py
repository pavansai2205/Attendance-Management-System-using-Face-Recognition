import os
import io
import base64
import numpy as np
import cv2
from flask import Flask, request, jsonify
from flask_cors import CORS
from deepface import DeepFace
from scipy.spatial.distance import cosine

app = Flask(__name__)
CORS(app)

# We use Facenet512 for higher accuracy over the standard Facenet model.
# Face detection backend is updated to retinaface for much more robust alignment.
MODEL_NAME = "Facenet512"

def base64_to_cv2(base64_string):
    """Converts a base64 string to an OpenCV image."""
    try:
        # Extract the base64 part of the data URI if present
        if "base64," in base64_string:
            base64_string = base64_string.split("base64,")[1]
            
        img_data = base64.b64decode(base64_string)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except Exception as e:
        print(f"Error decoding base64: {e}")
        return None

def get_embedding(img):
    """Extracts face embedding using DeepFace."""
    try:
        # represent returns a list of dictionaries (one for each detected face).
        # We enforce detector backend as 'opencv' or 'mtcnn'
        # 'skip_face_detection' might be false to ensure only a face is used, but if it fails, it throws error.
        
        # enforce_detection=True ensures bounding box is found.
        embeddings = DeepFace.represent(img_path=img, model_name=MODEL_NAME, enforce_detection=True, detector_backend='retinaface', align=True)
        
        if len(embeddings) == 0:
            return None
        
        # Return the embedding vector of the first face found
        return embeddings[0]["embedding"]
    except Exception as e:
        print(f"Error extracting embedding: {e}")
        return None

@app.route('/register', methods=['POST'])
def register_face():
    """Receives an image, detects a single face, and returns its embedding vector."""
    data = request.json
    if not data or 'image' not in data:
        return jsonify({"error": "Missing image data URI in request body"}), 400
        
    img = base64_to_cv2(data['image'])
    if img is None:
        return jsonify({"error": "Invalid base64 image data"}), 400
        
    embedding = get_embedding(img)
    if embedding is None:
        return jsonify({"error": "No face detected in the image or multiple faces detected."}), 400
        
    return jsonify({
        "success": True,
        "embedding": embedding, # This will be an array of floats
        "model": MODEL_NAME
    })

@app.route('/verify', methods=['POST'])
def verify_face():
    """Verifies a single face against a provided embedding."""
    data = request.json
    if not data or 'image' not in data or 'embedding' not in data:
        return jsonify({"error": "Missing image or embedding in request body"}), 400
        
    img = base64_to_cv2(data['image'])
    if img is None:
        return jsonify({"error": "Invalid base64 image data"}), 400
        
    current_embedding = get_embedding(img)
    if current_embedding is None:
        return jsonify({"error": "No face detected in the image"}), 400
        
    known_embedding = np.array(data['embedding'])
    current_embedding = np.array(current_embedding)
    
    # Calculate cosine distance (DeepFace verification commonly uses cosine or euclidean)
    # Cosine distance typically ranges from 0 to 2. Smaller is better.
    # Threshold for Facenet512 with cosine distance is typically around 0.30
    distance = cosine(known_embedding, current_embedding)
    
    threshold = 0.30 # DeepFace's default for Facenet512 cosine distance is 0.30
    is_match = bool(distance <= threshold)
    
    return jsonify({
        "success": True,
        "isMatch": is_match,
        "distance": distance,
        "threshold": threshold
    })

@app.route('/recognize', methods=['POST'])
def recognize_face():
    """Recognizes a face among a list of student embeddings."""
    data = request.json
    if not data or 'image' not in data or 'students' not in data:
        return jsonify({"error": "Missing image or students dictionary in request body"}), 400
        
    img = base64_to_cv2(data['image'])
    if img is None:
        return jsonify({"error": "Invalid base64 image data"}), 400
        
    current_embedding = get_embedding(img)
    if current_embedding is None:
        return jsonify({"error": "No face detected in the image"}), 400
        
    current_embedding_np = np.array(current_embedding)
    
    students = data['students'] # Expected format: { "studentId": [embedding_floats], ... }
    
    best_match_id = None
    best_distance = float('inf')
    threshold = 0.30 # Cosine distance threshold for Facenet512
    
    for student_id, student_embedding_list in students.items():
        if not student_embedding_list:
            continue
            
        known_embedding_np = np.array(student_embedding_list)
        
        # Calculate cosine distance
        distance = cosine(known_embedding_np, current_embedding_np)
        
        if distance < best_distance:
            best_distance = distance
            best_match_id = student_id
            
    is_match = False
    recognized_student_id = None
    
    if best_match_id and best_distance <= threshold:
        is_match = True
        recognized_student_id = best_match_id
        
    return jsonify({
        "success": True,
        "recognizedStudentId": recognized_student_id,
        "isMatch": is_match,
        "distance": best_distance,
        "threshold": threshold
    })

if __name__ == '__main__':
    # Use standard port 5000 for Python microservice
    print("Starting Face Recognition Service on port 5000...")
    # waitress is ready for production windows, but for dev we can just do app.run()
    app.run(host='127.0.0.1', port=5000, debug=True)
