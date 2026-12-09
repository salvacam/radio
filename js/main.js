document.addEventListener('DOMContentLoaded', function () {
  	app.init();
});

var app = {
	isLoading: false,
	pause: 1,
  	infoDiv: document.getElementById('info'),
  	pauseText: document.getElementById('pause'),
  	playText: document.getElementById('play'),
  	sleepText: document.getElementById('sleepText'),
  	waitText: document.getElementById('waitText'),
  	less: document.getElementById('less'),
  	more: document.getElementById('more'),
  	lessStationBtn: document.getElementById('lessStation'),
  	moreStationBtn: document.getElementById('moreStation'),
  	stationNameText: document.getElementById('stationName'),
  	estacionesConfig: document.getElementById('estacionesConfig'),
  	addStationBtn: document.getElementById('otro-bt'),
  	downloadEstacionesBtn: document.getElementById('downloadEstaciones'),
  	uploadEstacionesBtn: document.getElementById('uploadEstaciones'),
  	jsonFile: document.getElementById('jsonFile'),
  	sleepInterval: null,
  	playInterval: null,
  	sleep: 0,
  	audio: new Audio(),
  	isLoad: false,
  	stations: [
  		{
  			name: "LBC UK",
  			url: "http://media-ssl.musicradio.com/LBCUK"
  		},
		{
			name: "Radio Almaina",
			url: "https://radiobot.radioslibres.info/listen/radio_almaina/baja_calidad.mp3"
		}
  	],
  	configToggle: document.getElementById('configToggle'),
  	darkMode: document.getElementById('darkMode'),

  	init: function() {

		app.audio.mozAudioChannelType = 'content'; //audio bg play
		//app.audio.type = 'audio/mpeg';

    	app.playText.addEventListener('click', app.audiopausetoggle);
    	app.pauseText.addEventListener('click', app.pauseStream);    	
    	app.less.addEventListener('click', app.lessSleep);    	
    	app.more.addEventListener('click', app.moreSleep);    	
		app.lessStationBtn.addEventListener('click', app.lessStation);    	
    	app.moreStationBtn.addEventListener('click', app.moreStation);    
    	app.addStationBtn.addEventListener('click', app.addStation);

    	app.configToggle.addEventListener('click', app.changeConfig);
    	app.darkMode.addEventListener('click', app.changeDarkMode);

    	app.downloadEstacionesBtn.addEventListener('click', app.downloadEstaciones);
    	app.uploadEstacionesBtn.addEventListener('click', app.uploadEstaciones);
    	app.jsonFile.addEventListener('change', app.uploadEstacionesJson);

    	var stations_storage =  JSON.parse(localStorage.getItem("_radio_estaciones"));

		if (stations_storage != null && stations_storage.length > 0) {
			app.stations = stations_storage;
		}
		
		var darkMode = localStorage.getItem("_radio_dark");
		if (darkMode != null && darkMode == "true") {
			app.darkMode.checked = true;
			document.getElementsByTagName('body')[0].classList.toggle("dark");
		}

		app.actualizarEstaciones();

		app.loadStation(0, false);

	    if ('serviceWorker' in navigator) {
      		navigator.serviceWorker
        		.register('service-worker.js')
        		.then(function() {
          		//console.log('Service Worker Registered');
        	});
    	}
  	},

  	uploadEstacionesJson: function(e) {
		const archivo = e.target.files[0];
		if (!archivo) return;

		const lector = new FileReader();
		lector.onload = function(evento) {
			try {
				const datos = JSON.parse(evento.target.result);

				if (!Array.isArray(datos)) {
			    	throw new Error("El JSON no es un array");
				}

				const valido = datos.every(item =>
			    	typeof item === 'object' &&
			    	item !== null &&
			    	'url' in item &&
			    	'name' in item
			  	);

			  	if (!valido) {
			    	throw new Error("Cada elemento debe ser un objeto con 'url' y 'name'");
			  	}

				if (confirm("¿Estás seguro de guardar la lista subida?")) {		      
			        app.stations = datos;
			        localStorage.setItem("_radio_estaciones", JSON.stringify(app.stations));
			        app.actualizarEstaciones();

			        const config = document.getElementById('config');
			        if (config) config.scrollTop = 0;
				}
			} catch (err) {
				alert("Archivo JSON inválido: " + err.message);
			} finally {
				// Limpia el input para permitir volver a subir el mismo archivo si hace falta
				e.target.value = '';
			}
		};

		lector.readAsText(archivo);
  	},

  	uploadEstaciones: function() {
  		app.jsonFile.value = ''; // Permite volver a seleccionar el mismo archivo
		app.jsonFile.click();
  	},

  	downloadEstaciones: function() {
		const json = JSON.stringify(app.stations, null, 2);
		const blob = new Blob([json], { type: "application/json" });
		const url = URL.createObjectURL(blob);

		const a = document.createElement('a');
		a.href = url;
		a.download = 'radio.json';

		document.body.appendChild(a);
		a.click();
		a.remove();

		URL.revokeObjectURL(url);
  	},

  	manejarClickConfig: function(e) {
	  const btnEdit = e.target.closest('.editE');
	  if (btnEdit) {
	    app.editEpisodio(btnEdit.dataset.id);
	    return;
	  }

	  const btnDelete = e.target.closest('.deleteE');
	  if (btnDelete) {
	    app.deleteEpisodio(btnDelete.dataset.id);
	  }
	},

  	actualizarEstaciones: function () {
		app.estacionesConfig.textContent = "";
		for (var i = 0; i < app.stations.length; i++) {
			app.estacionesConfig.innerHTML += " <div><input data-id='" + i + "' name='nombre' type='text' class='smooth inputConfig' value='" 
				+ app.stations[i].name + "'></div><br>" 
				+ "<div><input data-id='" + i + "' name='url' type='text' class='smooth inputConfig' value='"  
				+ app.stations[i].url + "'></div><br>" 
	            + "<div class='text-right'>" 
	            + "<button data-id='" + i + "' class='btn-config btn-sm smooth editE'>" 
	            + "<img src='./img/edit.png' alt='Editar' width='30'></button>"
	            + "<button data-id='" + i + "' class='btn-config btn-sm smooth deleteE'>" 
	            + "<img src='./img/delete.png' alt='Editar' width='30'></button></div><br>";
		}
		
		app.estacionesConfig.removeEventListener('click', app.manejarClickConfig);
		app.estacionesConfig.addEventListener('click', app.manejarClickConfig);
	},

	addStation: function () {
		const nombre = document.getElementById('otro-txt').value.trim();
		const estacion = document.getElementById('otro-name').value.trim();

		if (nombre === "" || estacion === "") {
			alert("Introduce nombre y estación");
		} else {
			app.stations.push({ url: nombre, name: estacion });

			localStorage.setItem("_radio_estaciones", JSON.stringify(app.stations));
			app.actualizarEstaciones();
		}
	},
	
    deleteEpisodio: function(id) {
		if (confirm("¿Estás seguro de eliminar la estación " + app.stations[id].name + "?")) {
			app.stations.splice(Number(id), 1);
			localStorage.setItem("_radio_estaciones", JSON.stringify(app.stations));
			app.actualizarEstaciones();

			const config = document.getElementById('config');
			if (config) config.scrollTop = 0;
		}
    },

    editEpisodio: function(id) {
		const index = Number(id);
		const nombre = document.querySelector(`input[name="nombre"][data-id="${index}"]`).value.trim();
		const url = document.querySelector(`input[name="url"][data-id="${index}"]`).value.trim();

		if (nombre === "" || url === "") {
			alert("Introduce nombre y estación");
		} else {
			app.stations[index].url = url;
			app.stations[index].name = nombre;
			localStorage.setItem("_radio_estaciones", JSON.stringify(app.stations));
			app.actualizarEstaciones();

			const config = document.getElementById('config');
			if (config) config.scrollTop = 0;
		}
    },

	changeDarkMode: function () {
		document.getElementsByTagName('body')[0].classList.toggle("dark");
		let isDark = document.getElementById('darkMode').checked;
		localStorage.setItem("_radio_dark", isDark);
	},

  	changeConfig: function() {
        document.getElementById('config').classList.toggle('show');
    	document.getElementsByTagName('body')[0].classList.toggle('noscroll');
    },

	lessStation: function() {	
    	var wasPlaying = (app.pause == 0);
    	app.loadStation(app.currentIndex - 1, wasPlaying);
	},

	moreStation: function() {	
    	var wasPlaying = (app.pause == 0);
    	app.loadStation(app.currentIndex + 1, wasPlaying);
	},
	
	lessSleep: function() {	
		app.sleep = app.sleep - 5;

		if (app.sleep < 0) {
			app.sleep = 0;
		}
		app.setSleepTimer();
	},

	moreSleep: function() {	
		app.sleep = app.sleep + 5;
			
		if (app.sleep > 30) {
			app.sleep = 30;
		}
		app.setSleepTimer();
	},

	setSleepTimer: function() {		
		if (app.sleepInterval != null) {
			clearTimeout(app.sleepInterval);
		}	
		app.sleepText.innerText = app.sleep == 0 ? "Disabled" : app.sleep;
		if (app.sleep > 0) {
			app.sleepInterval = setTimeout(function(){ 
				app.pauseStream(); 				
				app.sleep = 0;
				app.sleepText.innerText = "Disabled";
				clearTimeout(app.sleepInterval);
				},
			  app.sleep * 60000); // 5000); // for test only 5 second not 1 minute
		}
	},

	showPlay: function() {
		app.waitText.classList.add('hide');
		app.pauseText.classList.remove('hide');
		app.infoDiv.classList.add("play");
		app.infoDiv.classList.remove("pause");
	},

	checkPlay: function() {
		app.isLoading = true;
		if (app.isLoad) { 
			app.showPlay(); 
			clearInterval(app.playInterval); 
			app.isLoading = false;
		}
	},

	audiopausetoggle: function() {
		if(app.pause == 1) {			
			app.setSleepTimer();
    		app.pause = 0;
        	app.audio.play();

			app.playText.classList.add("hide");
			if (app.isLoad) {
				app.showPlay();
			} else {
				app.waitText.classList.remove('hide');
				app.playInterval = setInterval( app.checkPlay, 1000);
			}
    	} else {
    		app.pauseStream();
    	}
	},

	pauseStream: function() {
		app.pause = 1;
    	app.audio.pause();
		app.playText.classList.remove("hide");
		app.pauseText.classList.add('hide');
		app.infoDiv.classList.add("pause");
		app.infoDiv.classList.remove("play");
	},

  	loadStation: function(index, autoPlay) {
  		if (app.stations.length === 0) return;

  		// Navegación circular
  		if (index < 0) {
  			index = app.stations.length - 1;
  		} else if (index >= app.stations.length) {
  			index = 0;
  		}

  		app.currentIndex = index;
  		var station = app.stations[app.currentIndex];

  		// Actualizar nombre en pantalla
  		app.stationNameText.innerText = station.name || ("Emisora " + (app.currentIndex + 1));

  		// Limpiar estado de carga anterior y asignar nueva URL
  		if (app.playInterval) {
  			clearInterval(app.playInterval);
  		}
  		app.isLoad = false;
  		app.isLoading = false;

  		app.audio.pause();
  		app.audio.src = '';
  		app.audio.load();
  		app.audio.src = station.url;
  		
		app.audio.onloadeddata = function() {
			app.isLoad = true;
		}

  		// Si ya estaba reproduciendo, iniciar la nueva emisora automáticamente
  		if (autoPlay) {
  			app.pause = 0;
  			app.audio.play();
  			app.playText.classList.add("hide");
			app.pauseText.classList.add('hide');
			app.waitText.classList.remove('hide');
			app.playInterval = setInterval(app.checkPlay, 1000);
  		}
  	}
};