import os

import boto3
from flask import Flask, jsonify, render_template, make_response
from dotenv import load_dotenv

load_dotenv()

app = Flask(
    __name__,
    template_folder="."
)

@app.route("/")
def index():
    response = make_response(render_template("index.html"))
    response.headers["Cache-Control"] = "no-cache, must-revalidate"
    
    return render_template("index.html")


@app.route("/api/models")
def get_models():

    models = {
        "agisoft": {
            "name": "Agisoft Metashape",
            "url": "https://pub-6b29ad776efe4ed1adecffc3251a62c7.r2.dev/Agisoft/Agisoft_Export_BCIT_HealthSciBd.ply",
            "type": "mesh"
        },
        "vggt": {
            "name": "VGGT",
            "url": "https://pub-6b29ad776efe4ed1adecffc3251a62c7.r2.dev/VGGT/VGGT_Export_recons_reposition.ply",
            "type": "pointcloud"
        }
    }

    return jsonify(models)


if __name__ == "__main__":
    app.run(debug=True, port=5000)


