FROM python:3.12-alpine
WORKDIR /app
COPY serve.py ./
COPY app/ ./app/
EXPOSE 8765
CMD ["python", "serve.py", "--host", "0.0.0.0", "--port", "8765"]
