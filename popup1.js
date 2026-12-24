


document.getElementById('subscribeButton').addEventListener('click', () => {
  window.open('https://buy.stripe.com/3csbKA9cGbZPadO3cc', '_blank'); // Replace with your actual Payment Link URL
});

document.querySelector('.share-btn').addEventListener('click', function() {
  if (navigator.share) {
      navigator.share({
          title: 'Image Resizer - Easy Image Editor for Web',
          text: 'Check out this awesome Chrome extension for resizing images fast!',
          url: 'https://chromewebstore.google.com/detail/image-resizer-extension/pjfbjgmjonkfdjkgplflnaeojcjeoimn',
      })
      .then(() => console.log('Successful share'))
      .catch((error) => console.log('Error sharing:', error));
  } else {
      // Fallback for browsers without Web Share API
      alert('Share this link: https://chromewebstore.google.com/detail/image-resizer-extension/pjfbjgmjonkfdjkgplflnaeojcjeoimn');
  }
});


// document.querySelector('.share-popup-btn').addEventListener('click', function() {
//   if (navigator.share) {
//       navigator.share({
//           title: 'Image Resizer - Easy Image Editor for Web',
//           text: 'Check out this awesome Chrome extension for resizing images fast!',
//           url: 'https://chromewebstore.google.com/detail/image-resizer-extension/pjfbjgmjonkfdjkgplflnaeojcjeoimn',
//       })
//       .then(() => console.log('Successful share'))
//       .catch((error) => console.log('Error sharing:', error));
//   } else {
//       // Fallback for browsers without Web Share API
//       alert('Share this link: https://chromewebstore.google.com/detail/image-resizer-extension/pjfbjgmjonkfdjkgplflnaeojcjeoimn');
//   }
// });

// In your background script or popup script

// Check if the user has completed the survey
chrome.storage.local.get(['surveyCompleted'], function(result) {
  if (!result.surveyCompleted) {
      showSurvey();
  }
});

// Function to show the survey
// function showSurvey() {
//   const surveyUrl = 'https://docs.google.com/forms/d/16wFXhKvtveoL4a1xuAWw135BwXNc1yKmU-5En3BKCA8/edit'; // Replace with your actual survey URL

//   // Create a modal or popup to display the survey link
//   const surveyModal = document.createElement('div');
//   surveyModal.style.position = 'fixed';
//   surveyModal.style.top = '50%';
//   surveyModal.style.left = '50%';
//   surveyModal.style.transform = 'translate(-50%, -50%)';
//   surveyModal.style.backgroundColor = 'white';
//   surveyModal.style.padding = '20px';
//   surveyModal.style.boxShadow = '0 4px 8px rgba(0, 0, 0, 0.2)';
//   surveyModal.style.zIndex = '10000'; // Ensure it is above other elements

//   // Add content to the modal
//   surveyModal.innerHTML = `
//       <h2>We Value Your Feedback!</h2>
//       <p>Help us improve your experience by completing a quick survey.</p>
//       <a href="${surveyUrl}" target="_blank">Take the Survey</a>
//       <button id="closeSurvey">Close</button>
//   `;

//   // Append the modal to the body
//   document.body.appendChild(surveyModal);

//   // Handle closing the survey
//   document.getElementById('closeSurvey').addEventListener('click', function() {
//       document.body.removeChild(surveyModal);
//       // Mark the survey as completed in storage
//       chrome.storage.local.set({ surveyCompleted: true });
//   });
// }

// In your existing popup1.js file




function resizeImage(file, targetWidth, targetHeight, callback) {
  const img = new Image();

  img.onload = function () {
    const width = img.width;
    const height = img.height;

    let newWidth = targetWidth;
    let newHeight = targetHeight;

    const aspectRatio = width / height;
    const targetRatio = targetWidth / targetHeight;

    if (aspectRatio > targetRatio) {
      newHeight = targetWidth / aspectRatio;
    } else {
      newWidth = targetHeight * aspectRatio;
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, (targetWidth - newWidth) / 2, (targetHeight - newHeight) / 2, newWidth, newHeight);

    canvas.toBlob((blob) => {
      callback(blob);
    }, file.type);
  };

  img.src = URL.createObjectURL(file);
}

document.addEventListener('DOMContentLoaded', function () {
  const resizeButton = document.getElementById('resizeButton');
  const fileInput = document.getElementById('fileInput');
  const widthInput = document.getElementById('widthInput');
  const heightInput = document.getElementById('heightInput');
  const formatSelect = document.getElementById('formatSelect');
  const resizedImageContainer = document.getElementById('resizedImageContainer');
  const downloadLink = document.getElementById('downloadLink');

  fileInput.addEventListener('change', function (event) {
    const file = event.target.files[0];

    if (file) {
      const reader = new FileReader();

      reader.onload = function (e) {
        // Display the selected image in the image display area
        const img = new Image();
        img.src = e.target.result;
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        resizedImageContainer.innerHTML = ''; // Clear previous image, if any
        resizedImageContainer.appendChild(img);
      };

      // Read the selected file as a data URL
      reader.readAsDataURL(file);
    }
  });

  // Function to show the survey toast
function showSurveyToast() {
  const toast = document.createElement('div');
  toast.textContent = "We'd love your feedback! Click here to take a quick survey.";
  toast.style.position = 'fixed';
  toast.style.bottom = '10px';
  toast.style.left = '50%';
  toast.style.transform = 'translateX(-50%)';
  toast.style.backgroundColor = '#4CAF50';
  toast.style.color = 'white';
  toast.style.padding = '10px';
  toast.style.borderRadius = '5px';
  toast.style.cursor = 'pointer';
  toast.addEventListener('click', () => {
      window.open('https://docs.google.com/forms/d/16wFXhKvtveoL4a1xuAWw135BwXNc1yKmU-5En3BKCA8/edit', '_blank'); // Open survey in a new tab
      document.body.removeChild(toast); // Remove toast after clicking
  });
  document.body.appendChild(toast);
}

// Check if the user has completed the survey
chrome.storage.local.get(['surveyCompleted', 'surveyShown'], function(result) {
  if (!result.surveyCompleted && !result.surveyShown) {
      // Show the survey toast after the first successful image resize
      showSurveyToast();
      // Mark as shown
      chrome.storage.local.set({ surveyShown: true });
  }
});

// Resize button click event
resizeButton.addEventListener('click', function () {
  const file = fileInput.files[0];
  const maxWidth = parseInt(widthInput.value);
  const maxHeight = parseInt(heightInput.value);
  const format = formatSelect.value;

  resizeImage(file, maxWidth, maxHeight, function (resizedBlob) {
      const resizedImage = new Image();
      resizedImage.src = URL.createObjectURL(resizedBlob);

      resizedImageContainer.innerHTML = '';
      resizedImageContainer.appendChild(resizedImage);

      downloadLink.href = URL.createObjectURL(resizedBlob);
      downloadLink.download = `resized_image.${format.split('/')[1]}`;
      downloadLink.style.display = 'block';

      // After the first resize, mark the survey as completed if the user agrees
      chrome.storage.local.set({ surveyCompleted: true });
  });
});

  resizeButton.addEventListener('click', function () {
    const file = fileInput.files[0];
    const maxWidth = parseInt(widthInput.value);
    const maxHeight = parseInt(heightInput.value);
    const format = formatSelect.value;

    resizeImage(file, maxWidth, maxHeight, function (resizedBlob) {
      const resizedImage = new Image();
      resizedImage.src = URL.createObjectURL(resizedBlob);

      resizedImageContainer.innerHTML = '';
      resizedImageContainer.appendChild(resizedImage);

      downloadLink.href = URL.createObjectURL(resizedBlob);
      downloadLink.download = `resized_image.${format.split('/')[1]}`;
      downloadLink.style.display = 'block';
    });
  });
});
