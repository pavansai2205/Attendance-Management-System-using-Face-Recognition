import kagglehub
import os
import glob
import csv

# Download latest version
path = kagglehub.dataset_download("huzaifa10/face-recognition-attendance-system-using-svm")
print("Path to dataset files:", path)
print("\n=== ALL FILES IN DATASET ===")

all_files = []
for f in glob.glob(path + "/**/*", recursive=True):
    all_files.append(f)
    size = os.path.getsize(f) if os.path.isfile(f) else 0
    kind = "FILE" if os.path.isfile(f) else "DIR "
    print(f"  {kind} {os.path.relpath(f, path)}  ({size} bytes)")

print("\n=== CSV FILES - FIRST 10 ROWS ===")
csv_files = [f for f in all_files if f.endswith('.csv') and os.path.isfile(f)]
for csv_path in csv_files:
    print(f"\n--- {os.path.relpath(csv_path, path)} ---")
    try:
        with open(csv_path, newline='', encoding='utf-8') as f:
            reader = csv.reader(f)
            for i, row in enumerate(reader):
                print(row)
                if i >= 10:
                    break
    except Exception as e:
        print(f"  Error reading: {e}")

print("\n=== STUDENT FOLDERS (image directories) ===")
student_dirs = []
for f in glob.glob(path + "/**", recursive=False):
    if os.path.isdir(f):
        print(f"  {os.path.basename(f)}")
        student_dirs.append(os.path.basename(f))

# Also check one level deeper
for f in glob.glob(path + "/*/*", recursive=False):
    if os.path.isdir(f):
        print(f"  {os.path.relpath(f, path)}")

print(f"\nDone. Dataset path for use in seeds: {path}")
