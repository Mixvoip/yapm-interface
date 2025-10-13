help:
	@echo "update: Updates project, installs dependencies and runs 'build'."
	@echo "build: Build project with backup restoration on failure."

build:
	@# Backup existing dist/pwa if it exists
	@if [ -d "dist/pwa" ]; then \
		echo "Backing up existing dist/pwa to dist/pwa.bk"; \
		mv dist/pwa dist/pwa.bk; \
	fi

	@# Run the build, silence any errors so we can restore the backup
	-npm run build

	@# Restore backup if build didn't create dist/pwa
	@if [ ! -d "dist/pwa" ] && [ -d "dist/pwa.bk" ]; then \
		echo "\033[31mBuild didn't create dist/pwa, restoring from backup\033[0m"; \
		mv dist/pwa.bk dist/pwa; \
	elif [ -d "dist/pwa.bk" ]; then \
		echo "\033[32mBuild successful, removing backup\033[0m"; \
		rm -rf dist/pwa.bk; \
	fi

gitPull:
	git pull

npmInstall:
	npm i --no-audit

update: gitPull npmInstall build
