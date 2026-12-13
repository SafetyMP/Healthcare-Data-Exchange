FROM alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf AS runtime
RUN apk upgrade --no-cache && apk add --no-cache python3

FROM runtime AS dependencies
COPY requirements.txt /requirements.txt
RUN apk add --no-cache py3-pip && \
    python3 -m pip install --target=/dependencies --ignore-installed --no-cache-dir \
    --only-binary=:all: --require-hashes -r /requirements.txt

FROM runtime
WORKDIR /app
COPY --from=dependencies /dependencies /dependencies
COPY chex_ai_governance ./chex_ai_governance
ENV PYTHONPATH=/app:/dependencies PYTHONDONTWRITEBYTECODE=1
USER 65532:65532
EXPOSE 8082
CMD ["python3", "-m", "uvicorn", "chex_ai_governance.main:app", "--host", "0.0.0.0", "--port", "8082"]
