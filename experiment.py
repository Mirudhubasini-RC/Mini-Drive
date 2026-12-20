"""The interview question, answered with a stopwatch.

Part 1: uploading (mostly WAITING)   -> 1 thread vs 8 threads
Part 2: heavy maths (mostly WORKING) -> one by one vs threads vs processes
"""
import json
import os
import time
import urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

SERVER = os.environ.get("SERVER", "http://localhost:8000")
CHUNK = 256 * 1024
FILES = 8
DATA = os.urandom(CHUNK * 4)  # every pretend file is 1 MiB = 4 chunks


def call(method, path, body, kind="application/octet-stream"):
    req = urllib.request.Request(SERVER + path, body, {"Content-Type": kind}, method=method)
    with urllib.request.urlopen(req) as r:
        return json.load(r)


def upload(i):
    about = json.dumps({"name": f"test{i}.bin", "size": len(DATA)}).encode()
    upload_id = call("POST", "/uploads", about, "application/json")["id"]
    for offset in range(0, len(DATA), CHUNK):
        call("PUT", f"/uploads/{upload_id}?offset={offset}", DATA[offset:offset + CHUNK])


def heavy_maths(_):
    total = 0
    for n in range(6_000_000):
        total += n * n
    return total


def stopwatch(label, job):
    clock, cpu = time.perf_counter(), time.process_time()
    job()
    clock, cpu = time.perf_counter() - clock, time.process_time() - cpu
    return label, clock, cpu


if __name__ == "__main__":
    print(f"\nPart 1: upload {FILES} files (waiting work)")
    for threads in (1, 8):
        with ThreadPoolExecutor(threads) as pool:
            label, clock, cpu = stopwatch(
                f"{threads} thread(s)", lambda: list(pool.map(upload, range(FILES))))
        print(f"  {label:<14}{clock:6.2f} s total, CPU busy for {cpu:5.2f} s "
              f"({100 * cpu / clock:.0f}% of the time)")

    cores = os.cpu_count()
    print(f"\nPart 2: 4 heavy sums (thinking work, this machine has {cores} cores)")
    print(f"  {'one by one':<14}{stopwatch('', lambda: [heavy_maths(i) for i in range(4)])[1]:6.2f} s")
    with ThreadPoolExecutor(4) as pool:
        print(f"  {'4 threads':<14}{stopwatch('', lambda: list(pool.map(heavy_maths, range(4))))[1]:6.2f} s")
    with ProcessPoolExecutor(4) as pool:
        print(f"  {'4 processes':<14}{stopwatch('', lambda: list(pool.map(heavy_maths, range(4))))[1]:6.2f} s")
