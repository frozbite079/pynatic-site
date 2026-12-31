#!/usr/bin/env bash
# Runs on the server: installs dependencies, updates the database and static files, restarts the site.
set -euo pipefail
cd "$(dirname "$0")/.."

source venv/bin/activate
pip install -q -r requirements.txt
python manage.py migrate --noinput
python manage.py collectstatic --noinput
sudo systemctl restart pynatic

for i in $(seq 1 20); do
  if curl -fsS -o /dev/null http://127.0.0.1:8000/; then
    echo "Deploy OK"
    exit 0
  fi
  sleep 2
done
echo "Site did not come back after the restart" >&2
sudo journalctl -u pynatic -n 30 --no-pager >&2
exit 1
